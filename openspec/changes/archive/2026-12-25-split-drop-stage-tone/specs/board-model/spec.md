## MODIFIED Requirements

### Requirement: Split containers read as groups and only leaf cells take drops

In a cards flow, split container headers SHALL read as groups: they carry a columns/rows layout
glyph and the same stage-tone header as their top-level column, while leaf cells keep solid cell
headers. While a card is in the air, container headers SHALL show a no-drop cursor, offer no gap
and refuse release; leaf cells at any nesting depth SHALL accept the drop without a dashed drag
outline.

#### Scenario: Telling split containers from target cells

- **WHEN** a column is split into a container with nested rows and a leaf cell
- **THEN** split container headers carry a layout glyph and the top-level column's stage tint
- **AND** leaf cell headers keep the solid cell style

#### Scenario: Dragging over containers and cells

- **WHEN** a card is dragged over a split container header and then over a leaf cell
- **THEN** the container header shows a no-drop cursor and no insertion gap and refuses the release
- **AND** the leaf cell shows no dashed outline and accepts the drop
