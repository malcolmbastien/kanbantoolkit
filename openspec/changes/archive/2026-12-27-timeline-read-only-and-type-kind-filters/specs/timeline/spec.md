## REMOVED Requirements

### Requirement: Timeline schedule changes go through one validated seam

**Reason**: Direct timeline scheduling is removed for now; dates are edited in the side drawer.

**Migration**: Use the item drawer's Overview date fields; the store's validated schedule seam remains available for future direct editing.

### Requirement: Dependencies are authored on the timeline

**Reason**: Direct link dragging and link actions are removed for now; the chart shows dependencies read-only.

**Migration**: Manage dependencies from the item drawer's Relationships tab. Dependency lines remain visible and selectable for detail.

### Requirement: Dependency cascade is opt-in and atomic

**Reason**: Reschedule dependents belonged to timeline dragging, which is removed for now.

**Migration**: No timeline cascade control is shown; saved `tlcascade` links remain readable state only.

### Requirement: Timeline supports multi-select and keyboard scheduling

**Reason**: Selection and keyboard date nudging existed only for direct timeline scheduling, which is removed for now.

**Migration**: Open the item drawer to edit dates.

### Requirement: Every writable Timeline entry exposes link and date actions

**Reason**: The hover link and calendar icons and their resize strips are removed for now.

**Migration**: Clicking a bar, marker or label opens the item drawer.

### Requirement: Timeline date actions open the side drawer

**Reason**: Replaced by the read-only Timeline requirement below, which keeps only the undated Schedule door.

**Migration**: Use the undated item's **Schedule** button or click any entry to open its drawer.

### Requirement: Scheduling can exclude weekends

**Reason**: Replaced by **Critical path can exclude weekends**, since direct scheduling and cascade are removed for now.

**Migration**: The exclude-weekends option continues to affect critical-path arithmetic.

## ADDED Requirements

### Requirement: Timeline is read-only for dates and links

The Timeline SHALL NOT show hover link or calendar actions, resize handles, drag scheduling, keyboard date nudging, selection, undo/redo, cascade controls or link authoring. Clicking a bar, marker or label SHALL open the item's side drawer; an undated item's **Schedule** control SHALL open it on Overview with dates editable there. Dependency lines SHALL remain visible and selectable for their detail, with no timeline edit action.

#### Scenario: Clicking a bar or label

- **WHEN** a person clicks a Timeline bar, milestone, due marker or label
- **THEN** the item's side drawer opens
- **AND** no drag, resize or link handle is shown

#### Scenario: Editing dates in the drawer

- **WHEN** a person changes target or due dates in the item drawer
- **THEN** the bar and row update
- **AND** no Timeline undo/redo or cascade control appears

#### Scenario: Schedule on an undated item

- **WHEN** a person activates **Schedule** on an item with no dates
- **THEN** the side drawer opens on Overview with its date fields

#### Scenario: Reading a dependency line

- **WHEN** a person selects a dependency line
- **THEN** its detail names both items and their sequence or overlap
- **AND** the timeline offers no link or remove action

### Requirement: Timeline marks are described

The Timeline SHALL show a **Marks** legend naming the target window, single-day target, due date and dashed rolled-up-from-children mark. Derived rows SHALL keep the rolled-up explanation in their tooltip.

#### Scenario: Reading the marker legend

- **WHEN** a person reads the Timeline marks legend
- **THEN** it names the target window, single-day target, due date and dashed rolled-up mark

#### Scenario: Reading a rolled-up initiative

- **WHEN** an initiative has no own dates but dated descendants
- **THEN** its marker is dashed and its tooltip says it is rolled up from children

### Requirement: Critical path can exclude weekends

The timeline SHALL offer an **Exclude weekends from scheduling** option (`tlweekdays`, saved in timeline views). When enabled, the critical-path pass SHALL use working-day arithmetic for durations, next-day boundaries and float; weekends SHALL NOT be hidden from the calendar, and stored dates SHALL NOT change.

#### Scenario: Friday finish, Monday start

- **WHEN** weekends are excluded and a blocker finishes on Friday before a dependent starts Monday
- **THEN** the dependency is tight with no weekend push

#### Scenario: Weekend float

- **WHEN** weekends are excluded and a task finishes on Friday with two working days of float
- **THEN** its float ends on Tuesday rather than the weekend

## MODIFIED Requirements

### Requirement: Timeline search and facets narrow the plan

The timeline SHALL offer search and filters for board, owner, stage, priority, card type, initiative kind, warnings-only and hide-done, with active result count and Clear filters. Filters narrow rows before layout without changing work or geometry; a matching descendant keeps its swimlane heading. Card type narrows cards, initiative kind narrows swimlanes, and mismatched filters leave no work. Search matches title, description, board, type and stage.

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

### Requirement: Timeline filters show choice counts

Each timeline filter (board, owner, stage, priority, card type and initiative kind) SHALL show how many entries match that choice under every other active filter, ignoring the field's own filter. Search remains the text query and warnings/done remain toggles; no-kind counts initiatives with no kind.

#### Scenario: Reading a filter's counts

- **WHEN** a person opens the timeline filter panel with an owner filter active
- **THEN** owner choices count all entries while board, stage and priority choices respect the owner filter

#### Scenario: Card type and initiative kind counts

- **WHEN** a person reads the card-type or initiative-kind filter choices
- **THEN** each choice shows its matching entry count under the other active filters
