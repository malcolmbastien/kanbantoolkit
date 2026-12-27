## MODIFIED Requirements

### Requirement: Linked workflows draw their own bands

A linked workflow SHALL appear as its own band on the program board. An initiatives flow SHALL draw
the initiative summary read-only; a cards flow SHALL draw its lanes and cards as an editable cards
workflow under the owning board's WIP policy and exit criteria. Its band SHALL name its board and
workflow, keep an **Open board** action, offer unlinking in Edit layout, and open a card from the
band read-only until it opens on its owning board.

#### Scenario: A linked cards workflow

- **WHEN** a program board links a team's cards workflow
- **THEN** its band shows that workflow's lanes and cards, not the board's initiatives or other cards flows
- **AND** cards can be moved and added from the band under the owning board's rules
- **AND** a card opened from the band is read-only until it opens on its owning board
- **AND** the band names the board and the cards flow

#### Scenario: Editing a linked cards workflow's design

- **WHEN** a person enters Edit layout on the program board
- **THEN** the linked cards band offers its workflow appearance and lane design controls
- **AND** saving updates the workflow on its owning board

#### Scenario: Unlinking a workflow

- **WHEN** a person unlinks one workflow in Edit layout
- **THEN** only that workflow's band is removed

### Requirement: Connections away from a board opens the card's board

For a connected card whose own board is the selected board, away from a board surface, activating
**Connections** SHALL open that board in the board view with the drawer still open, scope the lens
there and name that board in the tooltip.

#### Scenario: Connections away from a board

- **WHEN** a person opens Connections on a Team Atlas card while viewing the dashboard with Team Atlas selected
- **THEN** Team Atlas opens in the board view with the drawer still open and the lens scoped there

### Requirement: Off-board notice copy matches how the card reaches the view

The off-board notice's short detail copy SHALL adapt to how the card reaches the drawer: linked
workflow, external dependencies band, a card the current board does not show, or away from a board.
When the card's own board differs from the viewing board, it SHALL say the card is read-only here
and to open it on its own board to edit; away on its own selected board it SHALL say edits here
still change the card. It SHALL NOT use "Viewed from".

#### Scenario: A card shown in a program linked workflow

- **WHEN** a person opens a Team Nova card from a linked workflow on the Product Delivery program board
- **THEN** the detail says the card is shown here in a linked workflow on Product Delivery
- **AND** it says the card is read-only here and to open it on Team Nova to edit

#### Scenario: A card in the external dependencies band

- **WHEN** a person opens Team Nova's Identity platform from Team Atlas's external dependencies band
- **THEN** the detail says it is shown here as an external dependency on Team Atlas
- **AND** it says the card is read-only here and to open it on Team Nova to edit

#### Scenario: A card the current board does not show

- **WHEN** a person opens a Team Nova card on Team Atlas outside a linked workflow or the boundary band
- **THEN** the detail says the card is not shown on Team Atlas
- **AND** it says the card is read-only here and to open it on Team Nova to edit

#### Scenario: A card opened away from a board

- **WHEN** a person opens a Team Nova card while viewing a non-board view with Team Atlas selected
- **THEN** the detail says the card was opened away from a board
- **AND** it says the card is read-only here and to open it on Team Nova to edit

#### Scenario: A card opened away from its own selected board

- **WHEN** a person opens a Team Atlas card while viewing the dashboard with Team Atlas selected
- **THEN** the detail says the card was opened away from a board
- **AND** it says edits here still change the card

## REMOVED Requirements

### Requirement: Connections on an off-board card scopes the current board

**Reason**: A card whose own board differs from the board in front of the reader is read-only in
the drawer, so its Connections button is disabled until it opens on its own board.

**Migration**: See **A card that lives on another board disables the drawer Connections button** in
the dependencies spec.

## ADDED Requirements

### Requirement: A card that lives on another board is read-only in the drawer

When a card's own board differs from the board in front of the reader, its drawer SHALL be read-only
until the card opens on that own board: editing controls, comment composing, More edits, Mark
blocked and Connections are unavailable and no lease is taken. The notice SHALL say it is read-only
here and to open the card on its own board to edit.

#### Scenario: A Team Nova card opened on Team Atlas

- **WHEN** a person opens a Team Nova card while viewing Team Atlas
- **THEN** its title and fields are disabled, Mark blocked and More are absent and the comment composer is absent
- **AND** the notice says it is read-only here and to open it on Team Nova to edit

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
