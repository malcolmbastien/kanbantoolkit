## REMOVED Requirements

### Requirement: Timeline direct manipulation stays off

**Reason**: Replaced by **Timeline drawer opens deliberately** and **Timeline date fields edit inline on rows**.

**Migration**: Use the inline date fields on the row for dates; click a label title or bar for details.

### Requirement: Timeline dates edit in an inline editor

**Reason**: The desktop popup date editor is replaced by fields visible directly on each row.

**Migration**: Edit Target start, Target end and Due date in the row's inline fields; undated rows use the same fields in the bottom section.

### Requirement: Undated work is counted, dateable and never placed

**Reason**: The card tray and Schedule control are replaced by an inline row section at the bottom of the Timeline.

**Migration**: Use **Timeline undated rows edit inline** below.

### Requirement: The frozen column names the item it heads

**Reason**: The frozen column now carries visible editable date fields as well as names and counts.

**Migration**: See **Timeline date fields edit inline on rows** and **Timeline drawer opens deliberately**.

## ADDED Requirements

### Requirement: Timeline date fields edit inline on rows

Every dated Timeline row SHALL show **Target start**, **Target end** and **Due date** date fields directly in the frozen column, saving valid changes immediately through the validated schedule seam. Invalid windows SHALL show a reason and leave stored dates unchanged. Read-only or locked fields SHALL be disabled. A narrow phone window SHALL keep a compact date sheet opened by tapping a bar.

#### Scenario: Editing a date inline

- **WHEN** a person changes a row's target or due date field
- **THEN** the change saves immediately and the bar and row update
- **AND** no popup or side drawer opens

#### Scenario: Invalid window inline

- **WHEN** a person enters a target start after the target end
- **THEN** the row shows that target start cannot be after target end and stored dates do not change

#### Scenario: Read-only inline fields

- **WHEN** the person cannot edit the item or another tab holds it
- **THEN** the inline fields are disabled

#### Scenario: Narrow window

- **WHEN** a narrow window hides the inline fields
- **THEN** tapping a bar opens the compact date sheet

### Requirement: Timeline drawer opens deliberately

The Timeline side drawer SHALL open only from an item's label title, a bar or marker click, or an undated row title. Editing an inline date field and clicking row background SHALL NOT open it. The Timeline SHALL NOT show drag scheduling, resize handles, hover link or calendar actions, selection, undo/redo, cascade controls or link authoring; dependency lines remain selectable for read-only detail.

#### Scenario: Editing inline keeps the drawer closed

- **WHEN** a person edits a date field on a Timeline row
- **THEN** the side drawer stays closed and no popup opens

#### Scenario: Opening details deliberately

- **WHEN** a person clicks an editable label title or a bar or marker
- **THEN** the item's side drawer opens
- **AND** no drag, resize or link handle is shown

#### Scenario: Reading a dependency line

- **WHEN** a person selects a dependency line
- **THEN** its detail names both items and their sequence or overlap
- **AND** the timeline offers no link or remove action

### Requirement: Timeline undated rows edit inline

Undated work SHALL NOT be given an axis position. Top-level swimlanes SHALL count dated, undated and archived descendants (hidden dated rows when folded). **Items with no dates** SHALL be a bottom Timeline section of rows naming title, issue type, parent and status with inline date fields, committing together when focus leaves, with no helper copy or Schedule control. A lane's undated count highlights its rows, scrolls the first into view and focuses its first date field.

#### Scenario: A swimlane with undated descendants

- **WHEN** a top-level initiative has two dated children and one child with neither a target date nor a due date
- **THEN** the two dated children have rows
- **AND** the swimlane says that one item has no dates

#### Scenario: A wholly undated top-level initiative

- **WHEN** neither a top-level initiative nor any of its descendants has a target date or a due date
- **THEN** the initiative appears in the bottom Items with no dates section
- **AND** it is not drawn as a swimlane on the axis

#### Scenario: Dating an undated child

- **WHEN** a person fills target dates in the inline fields of an undated row and focus leaves the row
- **THEN** the row receives those dates, leaves the bottom section and gains its chart row
- **AND** its swimlane heading's counts update

#### Scenario: Jumping to undated work

- **WHEN** a person activates the undated count on a swimlane heading
- **THEN** that lane's undated rows are highlighted and the first scrolls into view
- **AND** its first date field takes focus

#### Scenario: Reading an undated row

- **WHEN** a person reads a row in the Items with no dates section
- **THEN** its issue type, parent, status and inline date fields are visible
- **AND** clicking its title opens the drawer while editing its fields does not
