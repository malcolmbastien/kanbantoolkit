## MODIFIED Requirements

### Requirement: Split containers read as groups and only leaf cells take drops

In a cards flow, every top-level column header SHALL wear its stage tint, whether a leaf or a split container. Nested leaf cells SHALL keep the solid cell header; every split container header, top-level or nested, SHALL share the stage header tint and carry a columns/rows glyph. Split container headers SHALL show a no-drop cursor, offer no gap and refuse release during a drag; leaf cells at any depth SHALL accept the drop without a dashed outline.

#### Scenario: Telling split containers from target cells

- **WHEN** a board has top-level leaf and split columns, and a split inside a column
- **THEN** every top-level column header wears its own stage tint
- **AND** nested containers share that same stage tint with a layout glyph while nested leaf cells keep solid headers

#### Scenario: Dragging over containers and cells

- **WHEN** a card is dragged over a split container header and then over a leaf cell
- **THEN** the container header shows a no-drop cursor and no insertion gap and refuses the release
- **AND** the leaf cell shows no dashed outline and accepts the drop
