## MODIFIED Requirements

### Requirement: A selected card is unmistakable on the board

A selected card SHALL wear a layered indigo frame above its header and footer with a 1px surface band clearing the 3px type cap, a faint indigo wash and a deeper shadow; the cap beneath SHALL use the frame indigo so no type-colour sliver shows. A small indigo check SHALL sit in the right cluster of its type/kind header strip ahead of status and priority marks without shifting them. The frame SHALL stay inside the card, distinct from multi-select, focus and drop-target rings.

#### Scenario: Selecting a typed card

- **WHEN** a person selects a regular Full or Summary card
- **THEN** the layered indigo frame overlays the header, body and footer without being cut off
- **AND** the 1px surface band clears the 3px type cap, whose own colour is replaced by the frame indigo
- **AND** the small indigo check sits before the header's status and priority marks without moving the type icon or label

#### Scenario: Another card selection state

- **WHEN** a card is boundary-highlighted, part of a multi-select group or a drop target
- **THEN** its existing slate outline, multi-select outline or drop-target ring is unchanged
