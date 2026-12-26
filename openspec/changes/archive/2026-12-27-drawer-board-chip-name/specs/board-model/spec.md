## ADDED Requirements

### Requirement: The drawer board chip reads the board's own name

On a card from another board, the drawer's board chip label SHALL be the board's own name with no
**On** prefix, while its accessible name and action still open the card on that board.

#### Scenario: A card from another board

- **WHEN** a person opens a card whose board differs from the board in front of them
- **THEN** the board chip reads the board's own name with no **On** prefix
- **AND** choosing it opens the card on that board
