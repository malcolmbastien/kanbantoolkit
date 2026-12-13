## ADDED Requirements

### Requirement: A card may carry a colour and related cards

A card SHALL optionally carry one colour of six lower-case hexadecimal digits and a list of other
cards it is related to (at most 200). A colour that is not six hexadecimal digits SHALL NOT be
stored. A card SHALL NOT be related to itself and SHALL NOT list the same card twice. A relation
SHALL read the same from both cards even when it is stored on one, and removing it SHALL remove it
from both. Neither value SHALL affect status, rollup, WIP, dependencies or warnings.

#### Scenario: A card is coloured and related

- **WHEN** a person sets a colour and relates the card to another card
- **THEN** the card keeps both after it is saved and read back
- **AND** the card face shows the colour as a strip down its left edge
- **AND** the other card lists this card under Related

#### Scenario: A relation is removed from the other side

- **WHEN** a person removes the relation from the card that does not store it
- **THEN** neither card lists the other

#### Scenario: A colour that is not a colour

- **WHEN** a card is written with the colour `rot` or `#e53935`
- **THEN** the card is stored without a colour

#### Scenario: An imported colour outside the presets

- **WHEN** a card carries a colour that is not among the eight presets
- **THEN** the card face and the drawer show it
- **AND** choosing nothing else leaves it in place
