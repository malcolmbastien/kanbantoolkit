## ADDED Requirements

### Requirement: Card titles lead the card face

At **Full** detail a card's title SHALL use the title type step (15 px, 16 px on a phone), on cards
and initiative cards alike. At **Summary**, **Compact** and the **Mini** hover layer the title SHALL
use body scale (13 px, 15 px on a phone). The title SHALL remain the largest text on the card face,
and existing wrapping and truncation rules SHALL stay unchanged.

#### Scenario: A Full card

- **WHEN** a board is drawn at Full detail
- **THEN** the card title's font size is 15 px on a wide window
- **AND** the type chip remains smaller than the title

#### Scenario: Summary and Compact

- **WHEN** the board is drawn at Summary or Compact detail
- **THEN** the card title's font size is 13 px
