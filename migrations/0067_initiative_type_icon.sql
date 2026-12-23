-- An optional icon beside an initiative kind's name.
--
-- An initiative kind is a board's own label for its initiatives, just as a card type is the
-- workspace's label for its cards. Like a card type and a tag it may carry one icon from the
-- curated set; nullable, so every existing kind stays as it is — no icon, nothing drawn.
ALTER TABLE board_initiative_types ADD COLUMN icon TEXT;
ALTER TABLE template_initiative_types ADD COLUMN icon TEXT;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (67, 'initiative_type_icon');
