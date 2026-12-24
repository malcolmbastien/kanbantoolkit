## ADDED Requirements

### Requirement: A saved filter can be updated in place

Every saved-filter row in the Card filters drawer and the board Search view SHALL offer an
**Update saved filter** control. Pressing it SHALL replace that saved filter's property filters and
text with the current active filters — the Search query when updated from Search — preserving its
name, id and board scope. It SHALL be disabled when no filter is active.

#### Scenario: Updating a saved filter

- **WHEN** a person applies a saved filter, changes its property filters or Search text, and presses its Update control
- **THEN** the saved entry keeps its name but stores the changed filters
- **AND** it is marked active with the current filters

#### Scenario: Updating with nothing active

- **WHEN** no filter is active
- **THEN** the Update controls are disabled
