## REMOVED Requirements

### Requirement: The timeline stays read-only

**Reason**: Replaced by direct schedule editing and dependency authoring through one validated write seam.

**Migration**: See **Timeline schedule changes go through one validated seam**, **Timeline bars, milestones and due markers edit dates directly** and **Dependencies are authored on the timeline** below.

## ADDED Requirements

### Requirement: Timeline schedule changes go through one validated seam

Schedule changes SHALL be computed in whole calendar days, keep `targetStartDate <= targetEndDate` (clamping a resize at the opposite edge) and leave due dates independent. One atomic store action SHALL validate every target before writing, refuse malformed days, reversed windows, archived items, leases and roles without `item.write`, announce why, log each date and use the normal sync/offline queue. A single-day target stays the milestone convention; clearing is explicit.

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

### Requirement: Timeline bars, milestones and due markers edit dates directly

Where the person may write the item, the timeline SHALL allow dragging a span body to move it, edge handles to resize, a milestone or due marker to move its date, and an unscheduled item's **Schedule** control onto a day as a one-day target. Derived bars SHALL NOT drag; clicking still opens the item. A date editor SHALL edit target and due dates, **Mark as milestone** and **Clear dates** by mouse, keyboard or touch. Local **Undo**/**Redo** steps recent changes; read-only work shows no handles.

#### Scenario: Editing a date without the drawer

- **WHEN** a person opens the date editor from a bar and saves new target dates
- **THEN** the bar and row update, the item drawer does not open, and Undo restores the prior dates

#### Scenario: Dropping an unscheduled item

- **WHEN** a person drags an unscheduled item's Schedule control onto a day
- **THEN** the item receives a one-day target on that day and leaves the unscheduled tray

#### Scenario: A read-only item

- **WHEN** the person lacks write permission or another tab holds the item
- **THEN** bars show no edit handles and the store refuses any scheduling write with a reason

### Requirement: Dependencies are authored on the timeline

A writable bar SHALL offer a link handle; dragging it onto another bar SHALL add a wait-for
`ItemLink` from the dragged blocker to the target dependent only when `canDepend` accepts the
pair. Selecting a dependency line or hidden notice SHALL show its detail, and editable endpoints
SHALL offer **Remove dependency**. No second dependency table or status field SHALL be created,
and conflict colouring SHALL re-evaluate from the updated links immediately.

#### Scenario: Linking two bars

- **WHEN** a person drags a bar's link handle onto another bar
- **THEN** a wait-for link is stored, logged on the dependent and drawn on the chart

#### Scenario: Refusing an invalid link

- **WHEN** the drag would link an item to itself, a parent or descendant, or close a cycle
- **THEN** no link is created and the reason is announced

#### Scenario: Removing a dependency

- **WHEN** a person selects a line and presses Remove dependency
- **THEN** the link leaves the workspace and the chart, and the removal is logged
