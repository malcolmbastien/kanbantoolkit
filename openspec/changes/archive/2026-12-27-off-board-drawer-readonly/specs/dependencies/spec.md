## ADDED Requirements

### Requirement: A card that lives on another board disables the drawer Connections button

The side drawer's **Connections** button SHALL be disabled when the open card's own board differs
from the board in front of the reader, even when the card has connections. The disabled button
SHALL stay visible with a title telling the reader to open the card on its own board to view its
connections, and SHALL not scope the lens. The board's own Connections toggle SHALL still draw
every edge whose endpoints it renders.

#### Scenario: A card from another board

- **WHEN** a person opens Team Nova's Identity platform from Team Atlas's external dependencies band
- **THEN** the drawer Connections button is disabled with a title saying to open it on Team Nova
- **AND** the button does not scope the lens

#### Scenario: A card from a program linked band

- **WHEN** a person opens a card from a linked workflow band on a program board
- **THEN** the drawer Connections button is disabled
- **AND** the program board's own Connections toggle still draws the cross-board edge

#### Scenario: A card away from a board on its own selected board

- **WHEN** a person opens a Team Atlas card from the dashboard with Team Atlas selected
- **THEN** the Connections button is enabled and opens Team Atlas with the lens scoped to the card
