## MODIFIED Requirements

### Requirement: Search filter dropdowns show matching counts

The board Search view's filter dropdowns SHALL show how many matching items each choice holds,
counted against the current Search query, stage and all other filters while ignoring that field's
own filter. Counts SHALL update with the query and filters, count zero as 0, be announced as an
item count, and align in one column with a fixed check slot so selecting a choice never moves a
count. **Any** or **All** choices count every item matching the other filters.

#### Scenario: Reading Type counts

- **WHEN** a person opens the Search Type filter with a query and other filters active
- **THEN** each type choice shows how many matching items carry that type under the other filters
- **AND** the current Type selection does not narrow its own group counts
- **AND** **All types** counts every item matching the other filters

#### Scenario: Counts follow the query and filters

- **WHEN** the query, stage or another filter changes
- **THEN** reopening a filter dropdown shows the updated counts
- **AND** a choice with no matching items shows 0

#### Scenario: A selected choice keeps counts aligned

- **WHEN** a person opens a filter dropdown with one choice selected
- **THEN** every choice's count shares the same right edge
- **AND** the selected check mark sits in its reserved slot without moving its count

#### Scenario: Counts on every dropdown

- **WHEN** a person opens Person, Priority, Tag, Initiative, Age or Created
- **THEN** its choices show matching-item counts for the current query, stage and other filters
