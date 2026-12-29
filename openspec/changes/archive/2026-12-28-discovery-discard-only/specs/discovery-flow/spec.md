## MODIFIED Requirements

### Requirement: Archive accepts discarded discovery work

The only file-away action on an option in any discovery stage SHALL be **Discard** — never **Archive** or **Delete**. Discarding SHALL ask for an optional reason, remove it from the live Discovery and End-to-end views, record it in the board's Archive as **Discarded** — never **Completed** — and allow it to be restored to its previous discovery cell. The Archive SHALL list discarded options beside filed delivery work.

#### Scenario: Abandoning an option

- **WHEN** a person discards an option in Explore with a reason
- **THEN** it leaves the live discovery flow and is recorded as Discarded in the Archive with the reason
- **AND** the card menu and drawer offer Discard only, with no Archive or Delete action
