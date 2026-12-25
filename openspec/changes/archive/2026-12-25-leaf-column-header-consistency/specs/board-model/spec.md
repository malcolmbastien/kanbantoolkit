## MODIFIED Requirements

### Requirement: Split containers read as groups and only leaf cells take drops

In a cards flow, only split container headers SHALL wear their stage tint and a columns/rows glyph;
leaf cell headers, including unsplit top-level stage columns, SHALL share the solid cell header.
While a card is in the air, container headers SHALL show a no-drop cursor, offer no gap and refuse
release; leaf cells at any nesting depth SHALL accept the drop without a dashed drag outline.

#### Scenario: Telling split containers from target cells

- **WHEN** a board has an unsplit top-level stage column and a split stage column
- **THEN** the unsplit column header uses the solid leaf-cell style and takes drops
- **AND** the split container header carries its stage tint and layout glyph while its leaf cells keep solid headers

#### Scenario: Dragging over containers and cells

- **WHEN** a card is dragged over a split container header and then over a leaf cell
- **THEN** the container header shows a no-drop cursor and no insertion gap and refuses the release
- **AND** the leaf cell shows no dashed outline and accepts the drop
