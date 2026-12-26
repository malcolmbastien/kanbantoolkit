## MODIFIED Requirements

### Requirement: A selected card is unmistakable on the board

A selected card SHALL wear a layered indigo frame drawn above its header and footer inside the card, with a 2px surface band inside it that clears the type cap, a faint indigo wash and a deeper shadow. A small indigo check SHALL sit in the right cluster of its type/kind header strip ahead of the status and priority marks without shifting them. The frame SHALL stay inside the card, distinct from multi-select, focus and drop-target rings.

#### Scenario: Selecting a typed card

- **WHEN** a person selects a regular Full or Summary card
- **THEN** the layered indigo frame overlays the header, body and footer without being cut off
- **AND** the 2px surface band clears the type cap so no sliver of its colour remains above the frame
- **AND** the small indigo check sits before the header's status and priority marks without moving the type icon or label

#### Scenario: Another card selection state

- **WHEN** a card is boundary-highlighted, part of a multi-select group or a drop target
- **THEN** its existing slate outline, multi-select outline or drop-target ring is unchanged
