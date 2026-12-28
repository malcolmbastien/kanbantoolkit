## MODIFIED Requirements

### Requirement: An initiative’s child window is derived from its dated work

The timeline SHALL derive each initiative’s child window from its dated descendants: the earliest
start and the latest end, counting a descendant’s target start, target end and due date. An
archived branch SHALL NOT contribute. The child window SHALL NOT change the item’s own dates,
status, rollup or section, and SHALL NOT be stored.

#### Scenario: The work below starts before the initiative

- **WHEN** an initiative has its own target window and a descendant starts earlier
- **THEN** the initiative keeps its own bar
- **AND** a dashed range on its row extends to cover the child window

#### Scenario: The initiative has no dates of its own

- **WHEN** an initiative has no target or due date but has dated descendants
- **THEN** it is drawn as a dashed bar covering the child window
- **AND** its tooltip says it is rolled up from children, with no "from children" text in the row
- **AND** it is not left in the unscheduled tray

#### Scenario: There is no dated work below

- **WHEN** an initiative has no dated descendants
- **THEN** no child window is invented
- **AND** its own dates, or its place in the unscheduled tray, are unchanged

### Requirement: The frozen column names the item it heads

The frozen column SHALL name an item's title, status, target window or due date, and progress only
for an initiative. A row names its board only when it differs from the board being read; a card
also names its type. A top-level swimlane names its dated, undated and archived counts, with a
non-derived child range in the tooltip. Clicking a label cell opens its drawer except its controls,
without a press closing the open drawer. The heading sits left of its descendants.

#### Scenario: A top-level swimlane heading

- **WHEN** a person reads a top-level initiative's heading on its own board
- **THEN** its status, dates, progress and dated, undated and archived counts are visible
- **AND** it does not repeat the board being read
- **AND** the heading's name begins to the left of its first child's name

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

### Requirement: Timeline colour lenses paint bars and carry a legend

The timeline SHALL offer a colour lens for stage (default), health, owner and board. The lens
SHALL paint every bar and milestone mark consistently and show a legend naming the values in
use; it SHALL be a reading only, never changing derived status, and SHALL survive in the page
address (`tlcolor`) and saved timeline views. The stage lens SHALL use the board root columns' own
header tints and dark ink, including theme-aware colours, rather than muted darkened chips.

#### Scenario: Reading the health lens

- **WHEN** a person chooses Health in Colour by
- **THEN** bars with at-risk, watch or clear health paint in those tones
- **AND** the legend names those tones and the link carries `tlcolor=health`

#### Scenario: Owner lens on a plan with unassigned work

- **WHEN** a person chooses Owner in Colour by
- **THEN** each primary owner gets a stable palette colour and unassigned work reads Unassigned in the legend

#### Scenario: Stage lens matches the board columns

- **WHEN** a person reads a stage-coloured Timeline bar or legend swatch
- **THEN** Backlog, Not Started, In Progress and Done use the same tint behind dark ink as the board columns
- **AND** the colours follow the active light or dark theme

### Requirement: Timeline dependency layers show and narrow

The timeline SHALL offer a show/hide dependency toggle and a conflicts-only toggle in the reading
toolbar, with the dependency legend beside its toggle, apart from the date scale controls.
Conflicts-only SHALL hide clear lines while leaving wait-for `ItemLink`s untouched. Dependencies
whose endpoints are collapsed or off screen SHALL NOT show a notice, list, count control or
secondary menu. Visibility and conflicts-only choices live in `tldeps`, `tlconflict` and saved
views.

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

### Requirement: Timeline bars, single-day targets and due markers edit dates directly

Where writable, the timeline SHALL allow dragging a span body to move it, edge handles to resize,
a single-day target or due marker to move its date, and an unscheduled item's **Schedule** control
onto a day as a one-day target. Derived bars SHALL NOT drag; clicking still opens the item. The
date editor SHALL edit target and due dates and offer **Clear dates**; Undo/Redo step recent
changes and read-only work shows no handles.

#### Scenario: Editing a date without the drawer

- **WHEN** a person opens the date editor from a bar and saves new target dates
- **THEN** the bar and row update, the item drawer does not open, and Undo restores the prior dates

#### Scenario: Dropping an unscheduled item

- **WHEN** a person drags an unscheduled item's Schedule control onto a day
- **THEN** the item receives a one-day target on that day and leaves the unscheduled tray

#### Scenario: A read-only item

- **WHEN** the person lacks write permission or another tab holds the item
- **THEN** bars show no edit handles and the store refuses any scheduling write with a reason

### Requirement: Timeline date and link windows dismiss outside and clear the drawer

The Timeline date editor and dependency picker SHALL close when the reader clicks outside them,
without acting on the board underneath — except that pressing another Timeline Schedule, calendar
or link trigger SHALL close the current window and activate that control directly. On a wide
window with a card or My work drawer open, both SHALL sit clear of the drawer rather than
overlapping it. Closing a window SHALL leave the open drawer open.

#### Scenario: Clicking outside the date editor

- **WHEN** a person clicks outside the date editor on ordinary board space
- **THEN** the editor closes and the board underneath does not act

#### Scenario: Switching directly to another date editor

- **WHEN** a date editor is open and a person clicks another Schedule control
- **THEN** the first editor closes and the second opens immediately

#### Scenario: Clicking outside the dependency picker

- **WHEN** a person clicks outside the dependency picker
- **THEN** the picker closes and the open side drawer stays open

#### Scenario: Windows beside an open drawer

- **WHEN** a person opens a date editor or dependency picker while a side drawer is open on a wide window
- **THEN** both windows sit to the left of the drawer without overlapping it
