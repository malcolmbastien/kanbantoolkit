## RENAMED Requirements

- FROM: `### Requirement: Undated work is counted, never placed`
- TO: `### Requirement: Undated work is counted, dateable and never placed`

## MODIFIED Requirements

### Requirement: Undated work is counted, dateable and never placed

Undated work SHALL NOT be given an axis position. A top-level swimlane SHALL count its dated,
undated and archived descendants (hidden dated rows instead of dated when folded). The undated
tray SHALL list wholly undated roots and every undated descendant with the same **Schedule**
control, even while the lane is folded; activating a heading's undated count SHALL take the reader
to that tray.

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
- **THEN** the undated tray scrolls into view and its first Schedule control takes focus

### Requirement: Timeline dependency layers narrow and keep hidden endpoints visible

The timeline SHALL offer a conflicts-only toggle hiding clear dependency lines and the
hidden-dependency control, leaving `ItemLink`s untouched. When an endpoint is collapsed or
off-screen, a compact count control SHALL appear only while such a dependency exists; activating it
SHALL reveal the dependency by expanding its lane and scrolling or fitting the axis, opening no
notice list, detail or removal control. State lives in `tldeps`, `tlconflict` and saved views.

#### Scenario: Conflicts-only on a clean sequence

- **WHEN** a person turns Conflicts only on with only clear dependencies in view
- **THEN** the lines disappear and the links remain in the workspace
- **AND** the link carries `tlconflict=1`

#### Scenario: Collapsing a lane that holds both ends of a link

- **WHEN** a person collapses the lane holding a blocker and its dependent
- **THEN** the line is replaced by a compact control naming one hidden dependency
- **AND** activating the control expands the lane and shows the line
- **AND** no detail bar opens

#### Scenario: An off-screen endpoint on the same board

- **WHEN** both endpoints live on the same board and the current zoom or scroll puts one off screen
- **THEN** the compact control names one hidden dependency
- **AND** activating it updates the timeline so the line and both endpoints are in view
- **AND** no notice list or removal control opens

#### Scenario: No hidden dependencies

- **WHEN** every dependency endpoint is in the visible axis and no lane holding an endpoint is collapsed
- **THEN** no hidden-dependency control is shown

### Requirement: Dependencies are authored on the timeline

A writable bar SHALL offer a link handle; dragging it onto another bar SHALL add a wait-for
`ItemLink` from blocker to dependent only when `canDepend` accepts the pair. Selecting a line
SHALL show its detail, and editable endpoints SHALL offer **Remove dependency**; the
hidden-dependency control SHALL NOT. No second dependency table or status field SHALL exist, and
conflict colouring SHALL re-evaluate from updated links immediately.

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

### Requirement: Timeline date and link windows dismiss outside and clear the drawer

The Timeline date editor and dependency picker SHALL close when the reader clicks outside them,
without acting on the board underneath. On a wide window with a card or My work drawer open, both
SHALL sit clear of the drawer rather than overlapping it. Closing a window SHALL leave the open
drawer open.

#### Scenario: Clicking outside the date editor

- **WHEN** a person clicks outside the date editor
- **THEN** the editor closes and the board underneath does not open an item or change dates

#### Scenario: Clicking outside the dependency picker

- **WHEN** a person clicks outside the dependency picker
- **THEN** the picker closes and the open side drawer stays open

#### Scenario: Windows beside an open drawer

- **WHEN** a person opens a date editor or dependency picker while a side drawer is open on a wide window
- **THEN** both windows sit to the left of the drawer without overlapping it
