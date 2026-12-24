## MODIFIED Requirements

### Requirement: The board Search view groups its filters

The board Search view SHALL keep its filters in one block: a **Filters** header with **No filters**
or **Filters active** beside **Clear filters** when active; a **Saved filters** row; eight aligned
fields (type, person, priority, tag, initiative, time in lane, created, last updated); **Stage**
and **Signals** groups. The lane-age field SHALL read **Time in lane**, empty choice **Any time in
lane**. Header and phone toggle SHALL NOT count categories; phones fold filters behind the toggle.

#### Scenario: Reading the filters on a wide window

- **WHEN** a person opens the board Search view
- **THEN** the eight fields share one aligned row of equal width
- **AND** the lane-age field reads **Time in lane** and its empty choice reads **Any time in lane**
- **AND** Stage and Signals appear as separate labelled groups below them
- **AND** the header says **No filters**
- **AND** **Saved filters** sits in its own row below the header, above the fields

#### Scenario: Narrowing the results

- **WHEN** a person chooses a filter without matching a saved set
- **THEN** **Filters active** sits beside **Clear filters**
- **AND** clearing restores **No filters** and removes the clear control

#### Scenario: Applying a saved filter

- **WHEN** a person applies a saved filter in Search
- **THEN** the Saved filters control names it and the header draws no separate saved-filter status
- **AND** the phone Filters toggle names it while the filter block is closed

#### Scenario: On a phone

- **WHEN** the Search view opens on a phone
- **THEN** the filter block stays behind the **Filters** toggle until it is opened

### Requirement: Search filter choices carry their vocabulary styling

The board Search view's Type, Priority, Tag and Initiative filters SHALL render each choice with
the same mark used elsewhere: card types with their colour/icon (None bare), initiatives with
their kind mark or Initiative type mark, priorities with their chevron and tone, and tags with
their colour/icon. The selected trigger SHALL show the chosen mark and label. The eight filter
fields SHALL stay aligned and the controls SHALL remain operable by keyboard and touch.

#### Scenario: Opening a styled Search filter

- **WHEN** a person opens Type, Priority, Tag or Initiative in the Search filter block
- **THEN** the options show the vocabulary marks and the selected option is marked

#### Scenario: Choosing a styled option

- **WHEN** a person chooses an option
- **THEN** the filter applies and the trigger shows that option's mark and label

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

- **WHEN** a person opens Person, Priority, Tag, Initiative, Time in lane, Created or Last updated
- **THEN** its choices show matching-item counts for the current query, stage and other filters
