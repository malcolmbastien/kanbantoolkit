-- A workflow's own colour and optional icon.
--
-- The coloured dot on a workflow header is now a mark the board may choose: a preset colour and
-- an optional glyph from the same curated set a card type or tag uses. Both are nullable; an
-- absent value keeps the board's default colour for that flow's kind.
ALTER TABLE board_flows ADD COLUMN color TEXT;
ALTER TABLE board_flows ADD COLUMN icon TEXT;
ALTER TABLE template_flows ADD COLUMN color TEXT;
ALTER TABLE template_flows ADD COLUMN icon TEXT;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (59, 'flow_appearance');
