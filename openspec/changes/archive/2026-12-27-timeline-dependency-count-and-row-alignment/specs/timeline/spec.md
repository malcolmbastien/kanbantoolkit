## MODIFIED Requirements

### Requirement: Timeline dependency layers show and narrow

The timeline SHALL offer a show/hide dependency toggle and conflicts-only toggle in the reading toolbar, the legend beside the toggle and its position fixed. The toggle SHALL show how many dependencies are drawable and disable with no legend at zero. Conflicts-only hides clear lines without touching `ItemLink`s; hidden endpoints show no notice, list or menu. Choices live in `tldeps`, `tlconflict` and saved views.

#### Scenario: Conflicts-only on a clean sequence

- **WHEN** a person turns Conflicts only on with only clear dependencies in view
- **THEN** the lines disappear and the links remain in the workspace
- **AND** the link carries `tlconflict=1`

#### Scenario: Collapsing a lane that holds both ends of a link

- **WHEN** a person collapses the lane holding a blocker and its dependent
- **THEN** the line disappears
- **AND** no hidden-dependency control, notice or detail bar appears

#### Scenario: An off-screen endpoint on the same board

- **WHEN** both endpoints live on the same board and the current zoom or scroll puts one off screen
- **THEN** the visible line layer updates with no hidden-dependency control or notice

#### Scenario: No hidden dependencies

- **WHEN** every dependency endpoint is in the visible axis and no lane holding an endpoint is collapsed
- **THEN** no hidden-dependency control is shown

#### Scenario: Dependency reading controls stay together

- **WHEN** Dependencies is shown on the Timeline
- **THEN** its toggle and sequence-clear/dates-overlap legend sit together in the reading toolbar
- **AND** the toggle is not beside the Today and scale controls

#### Scenario: Toggle position stays fixed

- **WHEN** a person activates or deactivates Dependencies so the legend appears or disappears
- **THEN** the Dependencies toggle keeps the same position

#### Scenario: Nothing to show

- **WHEN** no dependency line is drawable in the current view
- **THEN** the Dependencies toggle shows a count of zero and is disabled
- **AND** no dependency legend is shown

### Requirement: The frozen column names the item it heads

The frozen column SHALL name an item's title, status, target window or due date, and progress only for an initiative. A row names its board only when it differs from the board being read; a card also names its type. Top-level swimlanes name dated, undated and archived counts and align with childless initiatives, keeping the child range in the tooltip. Clicking a label cell opens its drawer except its controls, without a press closing it. The heading sits left of its descendants.

#### Scenario: A top-level swimlane heading

- **WHEN** a person reads a top-level initiative's heading on its own board
- **THEN** its status, dates, progress and dated, undated and archived counts are visible
- **AND** it does not repeat the board being read
- **AND** the heading's name begins to the left of its first child's name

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
