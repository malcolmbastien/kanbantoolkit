## MODIFIED Requirements

### Requirement: Archive accepts discarded discovery work

The only file-away action on an option in any discovery stage SHALL be **Discard** — never **Cancel**, **Archive** or **Delete**. Discarding SHALL ask for an optional reason, remove it from the live Discovery and End-to-end views, record it in the board's Archive as **Discarded** — never **Cancelled** or **Completed** — and allow it to be restored to its previous discovery cell. The Archive SHALL list discarded options beside filed and cancelled delivery work.

#### Scenario: Abandoning an option

- **WHEN** a person discards an option in Explore with a reason
- **THEN** it leaves the live discovery flow and is recorded as Discarded in the Archive with the reason
- **AND** the card menu and drawer offer Discard only, with no Cancel, Archive or Delete action

#### Scenario: Restoring an abandoned option

- **WHEN** a person restores that option from the Archive
- **THEN** it returns to its previous discovery cell

#### Scenario: Completed is never invented for an option

- **WHEN** an option is discarded from any discovery stage
- **THEN** the Archive never labels it Completed or Cancelled
