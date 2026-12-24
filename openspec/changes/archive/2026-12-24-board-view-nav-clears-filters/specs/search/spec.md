## REMOVED Requirements

### Requirement: A board text search carries into the Search view

**Reason**: Navigating between a board's top-nav views now clears active filters and the Search
query instead of carrying board text or finder words from one section to another.

**Migration**: See **Navigating board views clears active filters** below.

## ADDED Requirements

### Requirement: Navigating board views clears active filters

Switching between a board's top-nav views SHALL clear every active card filter and the Search
query, so card filters never follow from the Board view to Search or back, or between any other
sections of the board. The global finder's Search this board action SHALL still open Search with
its explicit words and no active card filters.

#### Scenario: Board filters do not follow into Search

- **WHEN** a person has active card filters or a Text filter on the Board view and opens Search
- **THEN** Search opens with an empty query, **No filters**, no summary line and the unfiltered live list

#### Scenario: Search filters do not follow back to the Board

- **WHEN** a person has a query or filters in Search and returns to the Board view
- **THEN** the Board opens with no active filters or active-filter bar and an empty Text field

#### Scenario: Moving between other board sections

- **WHEN** a person leaves a filtered Board or Search view for another top-nav section and returns
- **THEN** the active filters and Search query are cleared

#### Scenario: The global finder bridge

- **WHEN** a person opens Search from the global finder's bridge
- **THEN** Search uses the bridge's words as its query and no card filters are active
