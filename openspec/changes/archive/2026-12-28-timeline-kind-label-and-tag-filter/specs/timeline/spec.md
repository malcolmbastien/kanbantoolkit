## MODIFIED Requirements

### Requirement: The frozen column names the item it heads

The frozen column SHALL name an item's title, status, target window or due date, and progress only for an initiative. A row names its board only when different; a card names its type and an initiative its kind. Top-level swimlanes name dated, undated and archived counts and align with childless initiatives, keeping the child range in the tooltip. Clicking a label cell opens its drawer except its controls, without a press closing it. The heading sits left of descendants.

#### Scenario: A top-level swimlane heading

- **WHEN** a person reads a top-level initiative's heading on its own board
- **THEN** its status, dates, progress and dated, undated and archived counts are visible
- **AND** it does not repeat the board being read
- **AND** the heading's name begins to the left of its first child's name

#### Scenario: Initiative kind on the row

- **WHEN** an initiative carries a kind
- **THEN** its row and tooltip name that kind

#### Scenario: Headings align with or without children

- **WHEN** a top-level initiative has no expandable children beside one that does
- **THEN** both names and dots share the same left edge in the frozen column

#### Scenario: A card row

- **WHEN** a person reads a card below an initiative
- **THEN** its type is visible and it shows no percentage
- **AND** its due date is visible when it has one
- **AND** its board is named only when the card lives on another board

#### Scenario: Clicking a label cell

- **WHEN** a person clicks the dates or background of an initiative's label cell
- **THEN** that item's side drawer opens
- **AND** its group toggle, reorder and undated controls keep their own actions

#### Scenario: Pressing another label cell with a drawer open

- **WHEN** a drawer is open and a person presses down on another initiative's label cell
- **THEN** the open drawer remains visible until the click lands
- **AND** releasing opens the second item without a close-then-reopen flicker

### Requirement: Timeline search and facets narrow the plan

The timeline SHALL offer search and filters for board, owner, stage, priority, card type, initiative kind, tag, warnings-only and hide-done, with active result count and Clear filters. Filters narrow rows before layout without changing work; a matching descendant keeps its heading. Card type narrows cards, initiative kind narrows swimlanes, tags match carried tags, and mismatches leave no work. Search matches title, description, board, type and stage.

#### Scenario: Searching the plan

- **WHEN** a person types words in the timeline search
- **THEN** only matching entries remain and their swimlanes stay as context
- **AND** the controls show the visible count against the total

#### Scenario: No matches

- **WHEN** the active search or filters match no work
- **THEN** the chart says no work matches these filters rather than claiming nothing is dated
- **AND** Clear filters restores the full plan

#### Scenario: Filtering by card type and initiative kind

- **WHEN** a person chooses a card type or an initiative kind in the filter panel
- **THEN** cards of another type drop while initiative headings remain context, and swimlanes of another kind disappear
- **AND** the choice is carried by `tltype` or `tlkind`

#### Scenario: Filtering by tag

- **WHEN** a person chooses a tag in the filter panel
- **THEN** only entries carrying that tag remain under the other filters
- **AND** the choice is carried by `tltag`

### Requirement: Timeline filters show choice counts

Each timeline filter (board, owner, stage, priority, card type, initiative kind and tag) SHALL show how many entries match that choice under every other active filter, ignoring the field's own filter. Search remains the text query and warnings/done remain toggles; no-kind counts initiatives with no kind.

#### Scenario: Reading a filter's counts

- **WHEN** a person opens the timeline filter panel with an owner filter active
- **THEN** owner choices count all entries while board, stage and priority choices respect the owner filter

#### Scenario: Card type and initiative kind counts

- **WHEN** a person reads the card-type or initiative-kind filter choices
- **THEN** each choice shows its matching entry count under the other active filters

#### Scenario: Tag counts

- **WHEN** a person reads the tag filter choices
- **THEN** each tag shows how many entries carrying it match the other active filters

### Requirement: Timeline marks are described

The Timeline SHALL show a named **Marks** group naming the target window, single-day target, due date and dashed rolled-up-from-children mark. Derived rows SHALL keep the rolled-up explanation in their tooltip.

#### Scenario: Reading the marker legend

- **WHEN** a person reads the Timeline marks group
- **THEN** it names the target window, single-day target, due date and dashed rolled-up mark

#### Scenario: Reading a rolled-up initiative

- **WHEN** an initiative has no own dates but dated descendants
- **THEN** its marker is dashed and its tooltip says it is rolled up from children
