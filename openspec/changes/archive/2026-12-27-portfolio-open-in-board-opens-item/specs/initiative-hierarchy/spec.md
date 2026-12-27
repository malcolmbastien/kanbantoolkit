## ADDED Requirements

### Requirement: Portfolio open-in-board actions open the item on its home board

The mapped initiative's board-origin button and an issue's **Open in board** action SHALL open
the item on its origin board: navigate to that board and open the item in its drawer there. The
portfolio board itself SHALL still render no card drawer, and item titles on it SHALL remain
read-only in place.

#### Scenario: Opening a mapped initiative

- **WHEN** a person chooses a mapped initiative's board-origin button on a portfolio board
- **THEN** the initiative's home board opens
- **AND** the initiative's drawer is open there showing that initiative

#### Scenario: Opening a warning issue

- **WHEN** a person chooses **Open in board** on a warning issue in the expanded rollup
- **THEN** the issue's home board opens with that issue's drawer open
