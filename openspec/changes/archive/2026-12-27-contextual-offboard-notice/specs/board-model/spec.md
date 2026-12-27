## MODIFIED Requirements

### Requirement: A drawer opened off the card's page says where it lives

When a card is opened on another board, or away from a board view, the drawer SHALL show a
full-width notice under the title on every tab with a bold line naming the card's board, short
detail copy, and an **Open on <board>** control carrying an external-link icon. The utility row
SHALL NOT repeat the board link or draw an Open on board button.

#### Scenario: A card from another board

- **WHEN** a person opens a card on Team Nova while viewing Team Atlas
- **THEN** the notice names Team Nova and offers Open on Team Nova with an external-link icon
- **AND** its Open on control opens the card there

#### Scenario: A card opened away from a board

- **WHEN** a person opens a card while viewing a non-board view
- **THEN** the notice names its board and offers Open on that board
- **AND** its Open on control opens the card on that board

## ADDED Requirements

### Requirement: Off-board notice copy matches how the card reaches the view

The off-board notice's short detail copy SHALL adapt to how the card reaches the drawer: a card
shown in a program board's linked workflow, a card in the external dependencies band, a card the
current board does not show, or a card opened away from a board. Every case SHALL say edits here
still change the card on its own board and SHALL NOT use "Viewed from".

#### Scenario: A card shown in a program linked workflow

- **WHEN** a person opens a Team Nova card from a linked workflow on the Product Delivery program board
- **THEN** the detail says the card is shown here in a linked workflow on Product Delivery
- **AND** it says edits here still change the card on Team Nova

#### Scenario: A card in the external dependencies band

- **WHEN** a person opens Team Nova's Identity platform from Team Atlas's external dependencies band
- **THEN** the detail says it is shown here as an external dependency on Team Atlas
- **AND** it says edits here still change the card on Team Nova

#### Scenario: A card the current board does not show

- **WHEN** a person opens a Team Nova card on Team Atlas outside a linked workflow or the boundary band
- **THEN** the detail says the card is not shown on Team Atlas
- **AND** it says edits here still change the card on Team Nova

#### Scenario: A card opened away from a board

- **WHEN** a person opens a card while viewing a non-board view
- **THEN** the detail says the card was opened away from a board
- **AND** says edits here still change the card
