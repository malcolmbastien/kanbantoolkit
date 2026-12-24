## ADDED Requirements

### Requirement: Search filter dropdowns show matching counts

The board Search view's filter dropdowns SHALL show how many matching items each choice holds,
counted against the current Search query, stage and all other filters while ignoring that field's
own filter. Counts SHALL update with the query and filters, count zero as 0, and be announced as
an item count. **Any** or **All** choices count every item matching the other filters.

#### Scenario: Reading Type counts

- **WHEN** a person opens the Search Type filter with a query and other filters active
- **THEN** each type choice shows how many matching items carry that type under the other filters
- **AND** the current Type selection does not narrow its own group counts
- **AND** **All types** counts every item matching the other filters

#### Scenario: Counts follow the query and filters

- **WHEN** the query, stage or another filter changes
- **THEN** reopening a filter dropdown shows the updated counts
- **AND** a choice with no matching items shows 0

#### Scenario: Counts on every dropdown

- **WHEN** a person opens Person, Priority, Tag, Initiative, Age or Created
- **THEN** its choices show matching-item counts for the current query, stage and other filters

### Requirement: Search omits Sub-task items and Type choice

Search SHALL omit items whose type is Sub-task from results, counts and the board Search view's
Type filter choices, while leaving the workspace's Sub-task vocabulary and other surfaces
unchanged.

#### Scenario: Searching a board with a Sub-task item

- **WHEN** a live item on the board has the Sub-task type and its words match the query
- **THEN** it is absent from the Search results and filter counts

#### Scenario: Type choices in Search

- **WHEN** a person opens the Search Type filter
- **THEN** Sub-task is not offered as a choice
