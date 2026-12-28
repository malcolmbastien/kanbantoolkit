## REMOVED Requirements

### Requirement: The timeline link handle offers a keyboard and touch picker

**Reason**: The Timeline link action now opens the item's side drawer on Relationships, where dependencies are already authored; the separate searchable picker is removed.

**Migration**: Clicking, tapping or pressing Enter on a link handle opens the drawer on Relationships. Linking by drag remains and now also accepts drops on left-column row labels.

### Requirement: Timeline date and link windows dismiss outside and clear the drawer

**Reason**: The Timeline date editor and dependency picker no longer exist; date and link actions open the item's side drawer instead.

**Migration**: Date actions open the item drawer on Overview and link actions open it on Relationships. There are no Timeline popovers to dismiss.

### Requirement: Timeline bars, single-day targets and due markers edit dates directly

**Reason**: Date actions now open the item's side drawer on Overview instead of a separate Timeline date popover; direct drag and resize scheduling remains.

**Migration**: See **Timeline date actions open the side drawer** and **Dependencies are authored on the timeline** below for the revised interactions.

## ADDED Requirements

### Requirement: Timeline date actions open the side drawer

Writable Timeline items SHALL keep direct drag scheduling. Date actions — the calendar action, a resize-handle click, a touch hold or an undated item's **Schedule** click — SHALL open the item's side drawer on Overview, where target and due dates are edited and cleared. Derived bars SHALL NOT drag, and read-only work shows no handles.

#### Scenario: Editing dates through the drawer

- **WHEN** a person activates a date action from a bar or undated item
- **THEN** the item's side drawer opens on Overview with its date fields
- **AND** changing a field updates the bar and row

#### Scenario: Dropping an unscheduled item

- **WHEN** a person drags an unscheduled item's Schedule control onto a day
- **THEN** the item receives a one-day target on that day and leaves the unscheduled tray

#### Scenario: A read-only item

- **WHEN** the person lacks write permission or another tab holds the item
- **THEN** bars show no edit handles and the store refuses any scheduling write with a reason

## MODIFIED Requirements

### Requirement: Dependencies are authored on the timeline

A writable bar SHALL offer a link handle; dragging it onto another bar or a left-column row label SHALL add a wait-for `ItemLink` from blocker to dependent when `canDepend` accepts the pair, and the hovered target SHALL highlight. Activating the link handle by click, tap or Enter SHALL open the item's drawer on Relationships. Selecting a line SHALL show its detail, and editable endpoints SHALL offer **Remove dependency**.

#### Scenario: Linking two bars

- **WHEN** a person drags a bar's link handle onto another bar
- **THEN** a wait-for link is stored, logged on the dependent and drawn on the chart

#### Scenario: Dropping a link on the left label column

- **WHEN** a person drags a bar's link handle onto an eligible row label on the left
- **THEN** that row's label highlights as the target and the drop stores the same wait-for link

#### Scenario: Refusing an invalid link

- **WHEN** the drag would link an item to itself, a parent or descendant, or close a cycle
- **THEN** no link is created and the reason is announced

#### Scenario: Opening dependencies from the link handle

- **WHEN** a person clicks, taps or presses Enter on a writable bar's link handle
- **THEN** the item's side drawer opens on Relationships where its dependencies are listed

#### Scenario: Removing a dependency

- **WHEN** a person selects a line and presses Remove dependency
- **THEN** the link leaves the workspace and the chart, and the removal is logged

### Requirement: Every writable Timeline entry exposes link and date actions

Every writable chart entry — span, single-day target or derived bar — SHALL show hover and focus actions for its dates and dependency link. The date action SHALL open the item's drawer on Overview; the link action opens it on Relationships or begins a link drag. Derived bars SHALL keep both actions while remaining undraggable, and actions SHALL stay covered and inactive under the sticky label column.

#### Scenario: A span carries both actions

- **WHEN** a person hovers a writable span
- **THEN** its link and date actions are available

#### Scenario: A derived bar carries both actions without dragging

- **WHEN** a person hovers a derived initiative bar
- **THEN** its link and date actions are available
- **AND** the bar itself does not drag or resize

#### Scenario: An action scrolled under the label column

- **WHEN** an entry scrolls beneath the frozen initiative column
- **THEN** its actions are covered by the column and do not respond to hover or pointer input
