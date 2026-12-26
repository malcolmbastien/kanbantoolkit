## MODIFIED Requirements

### Requirement: A selected card is unmistakable on the board

A selected card SHALL wear a layered indigo frame above its header and footer with a faint indigo wash and a deeper shadow; the 3px type cap beneath SHALL use the frame indigo so no type-colour sliver shows. The frame SHALL have no inner surface hairline, and selection SHALL NOT add a check marker or other element to the card's header strip. The frame SHALL stay inside the card, distinct from multi-select, focus and drop-target rings.

#### Scenario: Selecting a typed card

- **WHEN** a person selects a regular Full or Summary card
- **THEN** the layered indigo frame overlays the header, body and footer without being cut off
- **AND** no inner surface hairline sits inside the frame
- **AND** the 3px type cap beneath the frame takes the frame indigo, so no type-colour sliver shows
- **AND** no check marker or extra header element appears, so the type icon and label keep their places

#### Scenario: Another card selection state

- **WHEN** a card is boundary-highlighted, part of a multi-select group or a drop target
- **THEN** its existing slate outline, multi-select outline or drop-target ring is unchanged
