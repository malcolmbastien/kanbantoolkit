## RENAMED Requirements

- FROM: `### Requirement: Timeline dependency layers narrow and keep hidden endpoints visible`
- TO: `### Requirement: Timeline dependency layers show and narrow`

## MODIFIED Requirements

### Requirement: Undated work is counted, dateable and never placed

Undated work SHALL NOT be given an axis position. A top-level swimlane SHALL count its dated,
undated and archived descendants (hidden dated rows instead of dated when folded). The undated
tray SHALL list wholly undated roots and every undated descendant with the same **Schedule**
control, even while the lane is folded; activating a heading's undated count SHALL highlight that
lane's items in the tray, scroll the first into view and focus its Schedule control.

#### Scenario: A swimlane with undated descendants

- **WHEN** a top-level initiative has two dated children and one child with neither a target date nor a due date
- **THEN** the two dated children have rows
- **AND** the swimlane says that one item has no dates

#### Scenario: A swimlane with undated and archived descendants

- **WHEN** a top-level initiative has one dated child, one undated child and one archived child
- **THEN** only the dated child has a row
- **AND** the heading says one dated, one undated and one archived

#### Scenario: A collapsed swimlane

- **WHEN** the person folds that swimlane
- **THEN** the heading says one hidden instead of one dated
- **AND** the undated and archived counts remain

#### Scenario: A wholly undated top-level initiative

- **WHEN** neither a top-level initiative nor any of its descendants has a target date or a due date
- **THEN** the top-level initiative appears in the undated tray
- **AND** it is not drawn as a swimlane on the axis

#### Scenario: Dating an undated descendant

- **WHEN** a person opens Schedule on an undated child in the undated tray and saves dates
- **THEN** the child receives those dates, leaves the tray and gains its row
- **AND** its swimlane heading's counts update

#### Scenario: Jumping to undated work

- **WHEN** a person activates the undated count on a swimlane heading
- **THEN** that lane's undated items in the tray are highlighted and the first scrolls into view
- **AND** its first Schedule control takes focus

### Requirement: The frozen column names the item it heads

The frozen column SHALL name an item's title, status, target window or due date, and progress for
an initiative only. A row SHALL name its board only when different from the board being read; a
card SHALL also name its type. A top-level swimlane SHALL name its dated, undated and archived
counts, leaving a non-derived child range in the tooltip. Clicking anywhere in an item's label cell
SHALL open its drawer, except its own controls. The heading SHALL sit left of its descendants.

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

### Requirement: Timeline dependency layers show and narrow

The timeline SHALL offer a toggle to show or hide dependency lines and a conflicts-only toggle
hiding clear dependency lines while leaving wait-for `ItemLink`s untouched. Dependencies whose
endpoints are collapsed or scrolled off screen SHALL NOT show a notice, list, count control or
secondary menu; they simply follow the visible layer. Visibility and conflicts-only choices live
in `tldeps`, `tlconflict` and saved views.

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

### Requirement: Dependencies are authored on the timeline

A writable bar SHALL offer a link handle; dragging it onto another bar SHALL add a wait-for
`ItemLink` from blocker to dependent only when `canDepend` accepts the pair. Selecting a line
SHALL show its detail, and editable endpoints SHALL offer **Remove dependency**. No second
dependency table or status field SHALL exist, and conflict colouring SHALL re-evaluate from
updated links immediately.

#### Scenario: Linking two bars

- **WHEN** a person drags a bar's link handle onto another bar
- **THEN** a wait-for link is stored, logged on the dependent and drawn on the chart

#### Scenario: Refusing an invalid link

- **WHEN** the drag would link an item to itself, a parent or descendant, or close a cycle
- **THEN** no link is created and the reason is announced

#### Scenario: Removing a dependency

- **WHEN** a person selects a line and presses Remove dependency
- **THEN** the link leaves the workspace and the chart, and the removal is logged

## ADDED Requirements

### Requirement: Every writable Timeline entry exposes link and date actions

Every writable chart entry — span, single-day target or derived bar — SHALL show hover and focus
actions to open its date editor and begin a dependency link. Derived bars SHALL keep both actions
while remaining undraggable. The actions SHALL paint beneath the sticky label column when the
entry scrolls under it and SHALL NOT receive hover or pointer input there.

#### Scenario: A span carries both actions

- **WHEN** a person hovers a writable span
- **THEN** its link and date-editor actions are available

#### Scenario: A derived bar carries both actions without dragging

- **WHEN** a person hovers a derived initiative bar
- **THEN** its link and date-editor actions are available
- **AND** the bar itself does not drag or resize

#### Scenario: An action scrolled under the label column

- **WHEN** an entry scrolls beneath the frozen initiative column
- **THEN** its actions are covered by the column and do not respond to hover or pointer input
