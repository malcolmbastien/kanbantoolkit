## ADDED Requirements

### Requirement: Split containers read as groups and only leaf cells take drops

In a cards flow, split container headers SHALL read as groups — a columns/rows glyph and, when
nested, a dashed header — while leaf cells keep solid headers. While a card is in the air, leaf cells
SHALL show a dashed drop outline; container headers SHALL show a no-drop cursor, offer no gap and
refuse release. Leaf cells at any nesting depth SHALL accept the drop.

#### Scenario: Telling split containers from target cells

- **WHEN** a column is split into a container with nested rows and a leaf cell
- **THEN** split container headers read as groups with a layout glyph and dashed style
- **AND** leaf cell headers keep the solid cell style

#### Scenario: Dragging over containers and cells

- **WHEN** a card is dragged over a split container header and then over a leaf cell
- **THEN** the container header shows a no-drop cursor and no insertion gap and refuses the release
- **AND** the leaf cell is outlined as a target and accepts the drop
