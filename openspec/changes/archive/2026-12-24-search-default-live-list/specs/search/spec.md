## ADDED Requirements

### Requirement: The board Search view lists live work without a query

With no query, the board Search view SHALL list the board's live cards and initiatives, paginated,
with the active Card filters and search-only Stage narrowing the list. It SHALL NOT show a summary
line before a query. A query SHALL narrow the same list and keep its result summary and match
excerpts. A board with no live items, or filters matching nothing, SHALL show an empty state.

#### Scenario: Opening Search with no query

- **WHEN** a person opens the board Search view with an empty query
- **THEN** the board's live items are listed, paginated, without match excerpts or a summary line
- **AND** applying a filter narrows the list

#### Scenario: A query narrows the list

- **WHEN** a person types a query
- **THEN** the result summary and match excerpts return and only matching live items are listed

#### Scenario: No live items or no filter matches

- **WHEN** the board has no live items, or the active filters match none
- **THEN** the view shows an empty state explaining the situation

### Requirement: A board text search carries into the Search view

When the board's Card filters drawer has a text filter or the global finder has typed words, and
a person opens the Search view from its tab, that text SHALL become the Search query and the
board-only text filter or finder words SHALL clear, so matching board items are shown. The global
finder bridge SHALL keep using the words it passes explicitly.

#### Scenario: Opening Search after a board text filter

- **WHEN** a person filters the board with the Cards text filter and then opens Search
- **THEN** the Search input contains that text and the matching board items are listed
- **AND** the board-only text filter is no longer active

#### Scenario: Opening Search after typing in the global finder

- **WHEN** a person types words in the top-bar workspace finder and opens the Search tab
- **THEN** the Search input contains those words and the matching board items are listed

#### Scenario: Global finder bridge

- **WHEN** a person opens Search from the global finder's bridge
- **THEN** Search uses the bridge's words as its query
