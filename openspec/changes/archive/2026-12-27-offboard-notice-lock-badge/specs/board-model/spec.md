## MODIFIED Requirements

### Requirement: Off-board notice copy matches how the card reaches the view

The off-board notice detail SHALL adapt to how the card reaches the drawer: linked workflow,
external dependencies band, not shown on the current board, or away from a board. When the card's
own board differs, the notice SHALL show a Read-only badge with a lock icon and the detail SHALL
say to open it on its own board to edit; away on its own selected board it SHALL say edits here
still change the card. It SHALL NOT use "Viewed from".

#### Scenario: A card shown in a program linked workflow

- **WHEN** a person opens a Team Nova card from a linked workflow on the Product Delivery program board
- **THEN** the notice shows a Read-only badge with a lock icon
- **AND** the detail says the card is shown here in a linked workflow on Product Delivery and to open it on Team Nova to edit

#### Scenario: A card in the external dependencies band

- **WHEN** a person opens Team Nova's Identity platform from Team Atlas's external dependencies band
- **THEN** the notice shows a Read-only badge with a lock icon
- **AND** the detail says it is shown here as an external dependency on Team Atlas and to open it on Team Nova to edit

#### Scenario: A card the current board does not show

- **WHEN** a person opens a Team Nova card on Team Atlas outside a linked workflow or the boundary band
- **THEN** the notice shows a Read-only badge with a lock icon
- **AND** the detail says the card is not shown on Team Atlas and to open it on Team Nova to edit

#### Scenario: A card opened away from a board

- **WHEN** a person opens a Team Nova card while viewing a non-board view with Team Atlas selected
- **THEN** the notice shows a Read-only badge with a lock icon
- **AND** the detail says the card was opened away from a board and to open it on Team Nova to edit

#### Scenario: A card opened away from its own selected board

- **WHEN** a person opens a Team Atlas card while viewing the dashboard with Team Atlas selected
- **THEN** the notice shows no Read-only badge
- **AND** the detail says the card was opened away from a board and edits here still change the card

### Requirement: A card that lives on another board is read-only in the drawer

When a card's own board differs from the board in front of the reader, its drawer SHALL be
read-only until the card opens on that own board: editing controls, comments composing, More edits,
Mark blocked and Connections are unavailable and no lease is taken. The notice SHALL show a
Read-only badge with a lock icon and say to open the card on its own board to edit.

#### Scenario: A Team Nova card opened on Team Atlas

- **WHEN** a person opens a Team Nova card while viewing Team Atlas
- **THEN** its title and fields are disabled, Mark blocked and More are absent and the comment composer is absent
- **AND** the notice shows a lock-marked Read-only badge and says to open it on Team Nova to edit

#### Scenario: Opening the card on its own board

- **WHEN** a person presses Open on Team Nova from the notice
- **THEN** Team Nova opens with the card's drawer editable and its Connections button available

#### Scenario: A program linked-workflow card

- **WHEN** a person opens a card from a linked cards band on a program board
- **THEN** its drawer is read-only until it opens on its owning board
- **AND** moving and adding cards from the band stays available

#### Scenario: A card away from a board on its own selected board

- **WHEN** a person opens a Team Atlas card from the dashboard with Team Atlas selected
- **THEN** its drawer stays editable
