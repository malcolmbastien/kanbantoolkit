## MODIFIED Requirements

### Requirement: A drawer opened off the card's page says where it lives

When a card is opened on another board, or away from a board view, the drawer SHALL show a
full-width notice under the title on every tab with a bold line naming the card's board, short
detail copy, and an **Open on <board>** control carrying an external-link icon. The utility row
SHALL NOT repeat the board link or draw an Open on board button. A card opened from its own
board's **Timeline** is on the board being read, so it SHALL show no off-board notice and remains
editable.

#### Scenario: A card from another board

- **WHEN** a person opens a card on Team Nova while viewing Team Atlas
- **THEN** the notice names Team Nova and offers Open on Team Nova with an external-link icon
- **AND** its Open on control opens the card there

#### Scenario: A card opened away from a board

- **WHEN** a person opens a card while viewing a non-board view
- **THEN** the notice names its board and offers Open on that board
- **AND** its Open on control opens the card on that board

#### Scenario: A card opened from its own board's Timeline

- **WHEN** a person opens a Team Atlas card while viewing Team Atlas's Timeline
- **THEN** no off-board notice appears
- **AND** the card's fields remain editable

#### Scenario: A card from another board opened on a Timeline

- **WHEN** a person opens a Team Nova card while viewing Team Atlas's Timeline
- **THEN** the off-board notice names Team Nova and marks the card read-only
- **AND** the card opens on Team Nova to edit

### Requirement: Off-board notice copy matches how the card reaches the view

The off-board notice detail SHALL adapt to how the card reaches the drawer: linked workflow,
external dependencies band, not shown on the current board, or away from a board. When the card's
own board differs, it SHALL show a Read-only lock badge and say to open it on that board to edit;
away on its own selected board it SHALL say edits still change the card. The card's own board's
**Timeline** SHALL show no notice, and it SHALL NOT say "Viewed from".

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

#### Scenario: A card on its own board's Timeline

- **WHEN** a person opens a Team Atlas card on Team Atlas's Timeline
- **THEN** no off-board notice is shown and the card stays editable
