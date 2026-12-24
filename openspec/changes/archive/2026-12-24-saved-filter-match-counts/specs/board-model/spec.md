## ADDED Requirements

### Requirement: Saved filters show matching card counts

Every saved-filter row in the Card filters drawer SHALL show how many cards on the active board
match that saved filter's own text and property filters. The count SHALL be independent of the
currently active filters, update when the board's work or the saved filter changes, and show 0
when nothing matches.

#### Scenario: Reading a saved filter's count

- **WHEN** a person saves a filter in the Card filters drawer
- **THEN** its row shows how many cards on this board that saved filter matches
- **AND** changing the live filters does not change the saved filter's count

#### Scenario: A saved filter matches nothing

- **WHEN** a saved filter's own filters match no cards on the board
- **THEN** its row shows 0

#### Scenario: Updating a saved filter

- **WHEN** a saved filter is updated or the board's work changes
- **THEN** its row shows the updated matching count
