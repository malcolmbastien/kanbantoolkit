# Design

A lane that holds a split uses the `STAGE_COLUMN[stage].header` tint and ink of the top-level stage
column, with the columns/rows group glyph; a leaf cell keeps the solid cell header. Container headers
keep their no-drop cursor and rejection in `BoardCanvas.gapUnder`, but leaf cells lose their
`data-drop-ready` dashed outline during a lift. Dropping on a leaf still resolves through its
`[data-lane-id]` DropColumn at every depth.
