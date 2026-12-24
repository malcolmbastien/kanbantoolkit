## ADDED Requirements

### Requirement: Saved filters show matching item counts in Search

Every saved-filter row in the board Search view's saved-filters list SHALL show how many live
items match that saved filter's own stored query text and property filters under Search rules,
independent of the current query, filters and stage. The count SHALL update when the board's work
or the saved filter changes, and show 0 when nothing matches.

#### Scenario: Reading a saved filter's Search count

- **WHEN** a person opens the Search view's saved-filters list
- **THEN** each saved-filter row shows how many live items its own stored text and filters match
- **AND** changing the current Search query, filters or stage does not change those counts

#### Scenario: A saved text filter matches nothing

- **WHEN** a saved filter's stored text and filters match no live items in Search
- **THEN** its row shows 0
