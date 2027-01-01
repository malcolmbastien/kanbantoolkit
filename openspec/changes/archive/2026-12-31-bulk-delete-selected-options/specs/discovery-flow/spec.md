## MODIFIED Requirements

### Requirement: Archive accepts discarded discovery work

The single-item file-away action on an option in any discovery stage SHALL be **Discard** — never **Cancel** or **Archive** — and its drawer and card menu SHALL offer no Delete. Discarding SHALL ask an optional reason, remove it from the live Discovery and End-to-end views, record it in the Archive as **Discarded** — never **Cancelled** or **Completed** — and allow restoration to its previous discovery cell. The Archive SHALL list discarded options beside filed and cancelled delivery work.

#### Scenario: Abandoning an option

- **WHEN** a person discards an option in Explore with a reason
- **THEN** it leaves the live discovery flow and is recorded as Discarded in the Archive with the reason
- **AND** the card menu and drawer offer Discard only, with no Cancel, Archive or Delete action

#### Scenario: Restoring an abandoned option

- **WHEN** a person restores that option from the Archive
- **THEN** it returns to its previous discovery cell

#### Scenario: Completed is never invented for an option

- **WHEN** an option is discarded from any discovery stage
- **THEN** it is never recorded as Completed

## ADDED Requirements

### Requirement: Multi-selected discovery options can be deleted

With several discovery options selected, the bulk bar SHALL offer **Delete** beside **Discard**,
confirm as deleting options permanently, and remove the selected options without an Archive row.

#### Scenario: Deleting selected options

- **WHEN** a person selects two discovery options and chooses Delete in the bulk bar
- **THEN** the confirmation asks to delete two options
- **AND** confirming removes both options from the board and leaves nothing in the Archive
