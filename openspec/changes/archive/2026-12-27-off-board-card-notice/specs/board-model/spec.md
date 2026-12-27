## ADDED Requirements

### Requirement: A drawer opened off the card's page says where it lives

When a card is opened on another board, or away from a board view, the drawer SHALL show a
full-width notice under the title on every tab naming the card's board, saying the card is not on
the page being viewed and that edits change the card where it lives, with a control that opens the
card on its board. The board chip SHALL remain on the utility row.

#### Scenario: A card from another board

- **WHEN** a person opens a card on Team Nova while viewing Team Atlas
- **THEN** the notice names Team Nova and Team Atlas
- **AND** its Open on Team Nova control opens the card there

#### Scenario: A card opened away from a board

- **WHEN** a person opens a card while viewing a non-board view
- **THEN** the notice says card is not on the page in front of them and names its board

### Requirement: Connections on an off-board card opens its board

Activating **Connections** on a card that is not on the card's own board surface SHALL switch to
the card's board in the board view, keep the drawer open on the card and scope the connections
lens there; the control's tooltip SHALL name that board. On the card's own board the control SHALL
keep toggling the lens as before.

#### Scenario: Connections from another board

- **WHEN** a person opens Connections on a card from Team Nova while viewing Team Atlas
- **THEN** Team Nova opens in the board view with the drawer still open
- **AND** the card's connections lens is active there and the notice is gone

#### Scenario: Connections on the card's own board

- **WHEN** the card is already on the board in front of the reader
- **THEN** Connections toggles the lens on that board without navigating
