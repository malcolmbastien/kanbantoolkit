## MODIFIED Requirements

### Requirement: Dependency link rows open the linked item

Each card-face dependency link row SHALL open the linked item in the side drawer on the current
board without opening or dragging the card the row sits on. When the linked item lives on another
board, the drawer SHALL carry its normal off-board notice and **Open on board** action instead of
navigating away. Rows SHALL be disabled when the card is locked, inert or read-only.

#### Scenario: Opening a linked item

- **WHEN** a person presses a link row for an item on another board
- **THEN** the current board stays in front and the linked item's drawer opens with its off-board notice
- **AND** the card carrying the row does not open or drag

#### Scenario: Locked, filtered or read-only

- **WHEN** the card is locked, inert or read-only
- **THEN** its Full link rows remain readable but disabled

## ADDED Requirements

### Requirement: Boundary dependencies render as compact summary rows

The **Dependencies from other boards** workflow SHALL render each external dependency as a compact
summary row within its stage column rather than full card chrome, at every board detail level. The
row SHALL name its title, identity when present, home board, waited-on count, compact waiting-card
links, and an Open action; selecting it SHALL keep highlighting its dependents and drawing its
Connections string.

#### Scenario: Reading a compact dependency row

- **WHEN** a board shows the Dependencies from other boards workflow at Full or any other detail level
- **THEN** each external dependency appears as a compact summary row with its title, home board, waited-on count and waiting-card links
- **AND** its Open action opens the external item in the drawer
- **AND** selecting the row still highlights its dependent cards and its Connections string

#### Scenario: No full card chrome

- **WHEN** the board detail changes between Full, Summary, Compact and Mini
- **THEN** dependency rows keep the compact summary height and layout
- **AND** they never render the full card header, footer or Mini hover layer
