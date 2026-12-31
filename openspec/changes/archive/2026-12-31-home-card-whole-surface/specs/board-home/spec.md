## ADDED Requirements

### Requirement: The whole board card opens its board

Choosing anywhere on a Workspace Home board card's surface — its description, reading strip,
footer or title — SHALL open that board. The card SHALL show a pointer cursor and carry the hover
cue across its title. The favourite star, kebab menu, menu contents and archived Unarchive SHALL
perform only their own action and SHALL NOT open the board.

#### Scenario: Choosing the card surface

- **WHEN** a person clicks the reading strip or description area of a board card
- **THEN** that board opens
- **AND** the card shows a pointer cursor

#### Scenario: Using a card action

- **WHEN** a person clicks the favourite star or opens the card's kebab menu
- **THEN** that action applies on Workspace Home
- **AND** the board does not open
