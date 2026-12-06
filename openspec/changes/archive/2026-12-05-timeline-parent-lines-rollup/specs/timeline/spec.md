## Purpose

Lets a Program board's timeline show the plan for the work below its top-level initiatives.

## ADDED Requirements

### Requirement: A Program timeline ties a child row to its parent

The frozen column of a Program timeline SHALL draw a guide from a parent row through its descendants, with a branch into each child. The guide SHALL stop at the parent’s last descendant. A collapsed swimlane SHALL hide the guides with the descendant rows it hides. The guide SHALL remain visible when the parent’s bar is outside the visible date axis.

#### Scenario: A child sits below its parent

- **WHEN** a Program timeline has a parent initiative with several descendants
- **THEN** a trunk descends from the parent’s row through the last descendant
- **AND** each child has a branch from that trunk
- **AND** the child’s indentation still places its name to the right

#### Scenario: A swimlane is collapsed

- **WHEN** a person collapses a swimlane
- **THEN** its descendant rows and their guides disappear
- **AND** the heading and its own guide to the next swimlane remain

### Requirement: An initiative’s child window is derived from its dated work

The timeline SHALL derive each initiative’s child window from its dated descendants: the earliest start and the latest end, counting a descendant’s target start, target end and due date. An archived branch SHALL NOT contribute. The child window SHALL NOT change the item’s own dates, status, rollup or section, and SHALL NOT be stored.

#### Scenario: The work below starts before the initiative

- **WHEN** an initiative has its own target window and a descendant starts earlier
- **THEN** the initiative keeps its own bar
- **AND** a dashed range on its row extends to cover the child window

#### Scenario: The initiative has no dates of its own

- **WHEN** an initiative has no target or due date but has dated descendants
- **THEN** it is drawn as a dashed bar covering the child window
- **AND** its row says it is rolled up from children
- **AND** it is not left in the unscheduled tray

#### Scenario: There is no dated work below

- **WHEN** an initiative has no dated descendants
- **THEN** no child window is invented
- **AND** its own dates, or its place in the unscheduled tray, are unchanged
