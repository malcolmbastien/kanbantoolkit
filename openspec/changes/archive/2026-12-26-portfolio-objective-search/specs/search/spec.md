## MODIFIED Requirements

### Requirement: The board Search view lists live work without a query

On team and program boards, the board Search view SHALL list the board's live cards and
initiatives when no query is entered, paginated, with active Card filters and search-only Stage
narrowing. It SHALL NOT show a summary line before a query; a query narrows the list with
results and excerpts. A board with no live items or no filter matches shows an empty state. A
portfolio board follows the objective Search requirement below.

#### Scenario: Opening Search with no query

- **WHEN** a person opens a card board's Search view with an empty query
- **THEN** the board's live items are listed, paginated, without match excerpts or a summary line
- **AND** applying a filter narrows the list

#### Scenario: A query narrows the list

- **WHEN** a person types a query
- **THEN** the result summary and match excerpts return and only matching live items are listed

#### Scenario: No live items or no filter matches

- **WHEN** the board has no live items, or the active filters match none
- **THEN** the view shows an empty state explaining the situation

### Requirement: Search shares the quick filters and shared-view links

On team and program boards, the Search filter block SHALL offer the five quick-filter chips and
self-contained shared-view links as the Card filters drawer does. A portfolio board's Search
instead offers **Period** and **Health** filters and no card quick filters or saved views.

#### Scenario: Toggling a quick filter in Search

- **WHEN** a person presses **Blocked** and **Urgent** in the Search Quick filters row
- **THEN** both chips are pressed and both filters narrow the results
- **AND** pressing one chip again removes only its facet

#### Scenario: Saving a Search view keeps the board layout

- **WHEN** a person with non-default board detail, sort, grouping or density saves a Search query and filters
- **THEN** the saved view captures those reading choices and reapplying it restores them

#### Scenario: Opening a shared Search view elsewhere

- **WHEN** another browser opens a copied Search view link
- **THEN** Search opens with the stored query, property filters and quick chips applied, and reading choices restored
- **AND** the URL no longer carries the `viewState` token

## ADDED Requirements

### Requirement: A portfolio board's Search reads its managed objectives

On a portfolio board, Search SHALL list one row per objective across periods: Objective, Key
results, Period, Progress, Health and Initiatives (a row list on phones). It SHALL match objective
titles, descriptions, key results, period names and mapped initiatives, showing the matched
excerpt. Period and Health filters carry counts with Clear filters. Card filters, quick filters,
saved views and the card table SHALL NOT appear. Choosing a row SHALL open the board focused on
that objective.

#### Scenario: Reading a portfolio Search without a query

- **WHEN** a person opens Search on a portfolio board
- **THEN** every objective is listed across periods with its key results, period, progress, health and mapped initiatives
- **AND** no card Type, Person, Priority, Tag, Stage, Signals, quick-filter or saved-view controls are drawn

#### Scenario: Searching objectives and their managed text

- **WHEN** a person searches a word in an objective title, description, key result, period or mapped initiative
- **THEN** the matching objectives are listed with the matched field and excerpt
- **AND** the summary names the result count and query, and the query stays in the URL

#### Scenario: Filtering portfolio objectives

- **WHEN** a person chooses a period or a health such as **No coverage** or **At risk**
- **THEN** the list narrows to those objectives and the filter choices show matching counts
- **AND** **Clear filters** clears the query and both filters

#### Scenario: Opening an objective from portfolio Search

- **WHEN** a person chooses an objective row or title
- **THEN** the board view opens with that objective's period selected
- **AND** its rail item is pressed and its focused detail is visible
