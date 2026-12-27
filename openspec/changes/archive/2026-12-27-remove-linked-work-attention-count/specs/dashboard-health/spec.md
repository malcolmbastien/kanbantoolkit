## MODIFIED Requirements

### Requirement: A program dashboard summarises linked work

A program dashboard SHALL show a **Linked work** card for each active board the program links. Each card SHALL name the board, show its initiatives' derived status counts and how many are open. It SHALL NOT show an attention count. Choosing a card SHALL open that board.

#### Scenario: A program links team boards

- **WHEN** a person opens a program board's dashboard
- **THEN** Linked work has one card per linked board
- **AND** each card shows that board's open initiatives and status counts
- **AND** the card does not show an attention count
- **AND** choosing a card opens the board

#### Scenario: A linked board has no initiatives

- **WHEN** a linked board has no initiatives
- **THEN** its card says it has none rather than inventing work
