-- Initiative kinds are renamed to initiative categories.
--
-- A board's own labels for its initiatives keep their rows, colours, icons and board ownership;
-- only the vocabulary changes. Existing items keep pointing at their category.
ALTER TABLE board_initiative_types RENAME TO board_initiative_categories;
ALTER TABLE template_initiative_types RENAME TO template_initiative_categories;
ALTER TABLE items RENAME COLUMN initiative_type_id TO initiative_category_id;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (72, 'initiative_categories');
