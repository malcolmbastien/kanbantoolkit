## ADDED Requirements

### Requirement: A selected card is unmistakable on the board

A selected card SHALL wear a layered indigo frame drawn inside the card with a 1px surface gap, a faint indigo wash and a deeper shadow, plus a small indigo check at the start of its type or kind header strip. The frame SHALL stay inside the card so a column edge cannot clip it, and selection SHALL remain distinct from multi-select, focus and drop-target rings.

#### Scenario: Selecting a typed card

- **WHEN** a person selects a regular Full or Summary card
- **THEN** it shows the layered indigo inset frame, faint indigo wash and stronger shadow
- **AND** a small indigo check leads its type strip
- **AND** the frame is not clipped by the column edge

#### Scenario: Another card selection state

- **WHEN** a card is boundary-highlighted, part of a multi-select group or a drop target
- **THEN** its existing slate outline, multi-select outline or drop-target ring is unchanged
