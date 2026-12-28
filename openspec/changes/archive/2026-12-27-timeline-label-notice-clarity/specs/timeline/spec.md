## RENAMED Requirements

- FROM: `### Requirement: A single-day target reads as a milestone`
- TO: `### Requirement: A single-day target reads as its date`
- FROM: `### Requirement: Timeline bars, milestones and due markers edit dates directly`
- TO: `### Requirement: Timeline bars, single-day targets and due markers edit dates directly`

## MODIFIED Requirements

### Requirement: The frozen column names the item it heads

The frozen column SHALL name an item's title, status, target window or due date, and progress for
an initiative only. A row SHALL name its board only when different from the board being read; a
card SHALL also name its type. A top-level swimlane SHALL name how many items sit below it and how
many lack dates, leaving a non-derived child range in the tooltip. The heading SHALL sit left of
its descendants.

#### Scenario: A top-level swimlane heading

- **WHEN** a person reads a top-level initiative's heading on its own board
- **THEN** its status, dates, progress and the count of items below are visible
- **AND** it does not repeat the board being read
- **AND** the heading's name begins to the left of its first child's name

#### Scenario: A card row

- **WHEN** a person reads a card below an initiative
- **THEN** its type is visible and it shows no percentage
- **AND** its due date is visible when it has one
- **AND** its board is named only when the card lives on another board

### Requirement: A single-day target reads as its date

A target window of one day SHALL show that day in its row and tooltip without a **Milestone**
label. A due-only item remains a **Due** date diamond and a due date beside a target window stays
a separate promise.

#### Scenario: Reading a single-day target

- **WHEN** an item has the same target start and end day
- **THEN** its frozen row and tooltip show that day without calling it a milestone

### Requirement: Timeline dependency layers narrow and keep hidden endpoints visible

The timeline SHALL offer a conflicts-only toggle that hides clear dependency lines and
hidden-dependency notices while leaving wait-for `ItemLink`s untouched. When a dependency endpoint
is collapsed or off-screen, a compact count toggle SHALL appear only while such a dependency
exists; opening it SHALL list notices naming both items, and choosing one SHALL open the same
detail as the line. Visibility and conflicts-only state live in `tldeps`, `tlconflict` and saved
views.

#### Scenario: Conflicts-only on a clean sequence

- **WHEN** a person turns Conflicts only on with only clear dependencies in view
- **THEN** the lines disappear and the links remain in the workspace
- **AND** the link carries `tlconflict=1`

#### Scenario: Collapsing a lane that holds both ends of a link

- **WHEN** a person collapses the lane holding a blocker and its dependent
- **THEN** the line is replaced by a compact count toggle naming one hidden dependency
- **AND** opening the toggle lists a notice naming the pair as hidden
- **AND** pressing the notice opens the dependency detail

#### Scenario: No hidden dependencies

- **WHEN** every dependency endpoint is in the visible axis and no lane holding an endpoint is collapsed
- **THEN** no hidden-dependency toggle is shown

### Requirement: Timeline schedule changes go through one validated seam

Schedule changes SHALL be computed in whole calendar days, keep `targetStartDate <= targetEndDate`
(clamping a resize at the opposite edge) and leave due dates independent. One atomic store action
SHALL validate every target before writing, refuse malformed days, reversed windows, archived
items, leases and roles without `item.write`, announce why, log each date and use the normal
sync/offline queue. A single-day target remains one target day; clearing is explicit.

#### Scenario: Moving a span

- **WHEN** a person drags a writable span two days later
- **THEN** both target dates move two days and the due date stays put
- **AND** each changed date is logged and queued like any other accepted field edit

#### Scenario: Resizing through the opposite edge

- **WHEN** a person drags a start edge beyond its target end
- **THEN** the start clamps to the end day instead of writing a reversed window

#### Scenario: An atomic refusal

- **WHEN** a batch contains a reversed window, an archived item or a locked item
- **THEN** no item in the batch changes and the reason is announced

### Requirement: Timeline bars, single-day targets and due markers edit dates directly

Where writable, the timeline SHALL allow dragging a span body to move it, edge handles to resize,
a single-day target or due marker to move its date, and an unscheduled item's **Schedule** control
onto a day as a one-day target. Derived bars SHALL NOT drag; clicking still opens the item. The
date editor SHALL edit target and due dates and offer **Single-day target** and **Clear dates**;
Undo/Redo step recent changes and read-only work shows no handles.

#### Scenario: Editing a date without the drawer

- **WHEN** a person opens the date editor from a bar and saves new target dates
- **THEN** the bar and row update, the item drawer does not open, and Undo restores the prior dates

#### Scenario: Dropping an unscheduled item

- **WHEN** a person drags an unscheduled item's Schedule control onto a day
- **THEN** the item receives a one-day target on that day and leaves the unscheduled tray

#### Scenario: A read-only item

- **WHEN** the person lacks write permission or another tab holds the item
- **THEN** bars show no edit handles and the store refuses any scheduling write with a reason
