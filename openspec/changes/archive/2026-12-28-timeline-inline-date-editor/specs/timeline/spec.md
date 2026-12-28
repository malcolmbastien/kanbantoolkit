## REMOVED Requirements

### Requirement: Timeline is read-only for dates and links

**Reason**: Dates are now edited through a compact inline date editor instead of the side drawer.

**Migration**: Clicking a bar, marker, label date line or Schedule opens the inline date editor; label titles and backgrounds still open the drawer.

## ADDED Requirements

### Requirement: Timeline direct manipulation stays off

The Timeline SHALL NOT show drag scheduling, resize handles, hover link or calendar actions,
keyboard date nudging, selection, undo/redo, cascade controls or link authoring. Label titles and
backgrounds SHALL open the item drawer. Dependency lines SHALL remain visible and selectable for
their detail without timeline edit actions.

#### Scenario: Clicking a label title

- **WHEN** a person clicks an item's label title or background
- **THEN** its side drawer opens
- **AND** no drag, resize or link handle is shown

#### Scenario: Reading a dependency line

- **WHEN** a person selects a dependency line
- **THEN** its detail names both items and their sequence or overlap
- **AND** the timeline offers no link or remove action

### Requirement: Timeline dates edit in an inline editor

Clicking a bar, marker, due marker, label date line or undated **Schedule** SHALL open a compact
date editor anchored beside it with **Target start**, **Target end**, **Due date**, **Save dates**,
**Clear dates** and **Open details**. Saving and clearing SHALL use the validated schedule seam,
close on success, and keep invalid windows open with a reason. An outside press SHALL close
without acting underneath; another date trigger SHALL switch directly.

#### Scenario: Editing dates on a bar

- **WHEN** a person clicks a Timeline bar and changes dates
- **THEN** the inline editor opens without opening the side drawer
- **AND** saving updates the bar and row and closes the editor

#### Scenario: Invalid date window

- **WHEN** a person saves a target start after target end in the inline editor
- **THEN** the editor stays open and says target start cannot be after target end

#### Scenario: Clearing dates

- **WHEN** a person activates **Clear dates** in the inline editor
- **THEN** target start, target end and due date clear and the editor closes

#### Scenario: Switching or dismissing

- **WHEN** a person presses another Timeline date trigger while the editor is open
- **THEN** the editor moves to that item
- **AND** clicking outside closes it without acting on the board underneath

#### Scenario: Opening details

- **WHEN** a person presses **Open details** in the inline editor
- **THEN** the compact editor closes and the item's full drawer opens

#### Scenario: Read-only work

- **WHEN** the item cannot be edited by this person or is held in another tab
- **THEN** clicking it opens its side drawer instead of the inline editor

## MODIFIED Requirements

### Requirement: The frozen column names the item it heads

The frozen column SHALL name an item's title, status, target window or due date, and progress only for an initiative. A row names its board only when different; a card names its type and an initiative its kind. Top-level swimlanes name dated, undated and archived counts and align with childless initiatives, keeping the child range in the tooltip. Clicking a label cell opens its drawer except its date line and controls without a press closing it. The heading sits left of descendants.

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

- **WHEN** a person clicks the title or background of an initiative's label cell
- **THEN** that item's side drawer opens
- **AND** its group toggle, reorder and undated controls keep their own actions
- **AND** its date line opens the inline date editor

#### Scenario: Pressing another label cell with a drawer open

- **WHEN** a drawer is open and a person presses down on another initiative's label cell
- **THEN** the open drawer remains visible until the click lands
- **AND** releasing opens the second item without a close-then-reopen flicker
