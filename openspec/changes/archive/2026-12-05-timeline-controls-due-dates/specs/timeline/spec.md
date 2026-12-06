## Purpose

Lets a Program board's timeline show the plan for the work below its top-level initiatives.

## MODIFIED Requirements

### Requirement: A swimlane shows all dated descendants, including cards

A Program board's swimlane SHALL include every non-archived descendant of its top-level initiative that has a target start date, a target end date, or a due date, whether the descendant is an initiative or a card. Descendants from other boards SHALL be included. An item SHALL NOT appear in more than one swimlane.

#### Scenario: A team card below a nested initiative

- **WHEN** a card on a linked team board is a descendant of an initiative in the swimlane
- **THEN** the card appears on its own row beneath that initiative
- **AND** its board is named in the row

#### Scenario: An archived descendant

- **WHEN** a descendant is archived
- **THEN** it is absent from the swimlane

### Requirement: Undated work is counted, never placed

A descendant with neither a target date nor a due date SHALL NOT be given a position on the axis. The swimlane SHALL name how many descendants have no dates. A top-level initiative with no dated work anywhere below it SHALL appear in the unscheduled tray.

#### Scenario: A swimlane with undated descendants

- **WHEN** a top-level initiative has two dated children and one child with neither a target date nor a due date
- **THEN** the two dated children have rows
- **AND** the swimlane says that one item has no dates

#### Scenario: A wholly undated top-level initiative

- **WHEN** neither a top-level initiative nor any of its descendants has a target date or a due date
- **THEN** the top-level initiative appears in the unscheduled tray
- **AND** it is not drawn as a swimlane on the axis

## ADDED Requirements

### Requirement: A due date is a key date of its own

The timeline SHALL mark an item's due date on its row, separately from its target window. A due date SHALL NOT change the target window, status, rollup or section. An item with a due date but no target date SHALL be placed at the due date rather than left in the unscheduled tray. A due date outside the target window SHALL widen the axis to hold it.

#### Scenario: A due date beside a target window

- **WHEN** an item has a target window and a due date
- **THEN** its bar keeps the target window
- **AND** a distinct due marker appears at the due date
- **AND** the frozen row names the due date

#### Scenario: A due date with no target dates

- **WHEN** an item has a due date and neither target date
- **THEN** it is drawn as a due milestone on that day
- **AND** it is not in the unscheduled tray

#### Scenario: A due date outside the target window

- **WHEN** an item's due date falls after its target end date
- **THEN** the axis includes the due date
- **AND** the due marker is drawn on the row

### Requirement: The zoom control shows every step

The timeline zoom control SHALL show all available steps at once and SHALL mark the selected step. Choosing a step SHALL change the day width, and the selected step SHALL remain part of the page's address.

#### Scenario: Every step is visible

- **WHEN** a person reads the timeline header
- **THEN** Compact, Normal and Wide are all offered
- **AND** the current one is marked selected

#### Scenario: Choosing a step

- **WHEN** a person chooses Wide
- **THEN** a day is drawn at the wide width
- **AND** the address names the wide step

### Requirement: The timeline opens on today and can return to it

When today lies inside the timeline's axis, the timeline SHALL open with today in the visible part of the axis. A named **Today** action SHALL bring today back into view after the reader has scrolled away. When today lies outside the axis, the action SHALL be unavailable rather than invent a day.

#### Scenario: The first reading of a board

- **WHEN** a person opens a board's timeline and today is inside its axis
- **THEN** the today marker is visible without scrolling

#### Scenario: Returning to today

- **WHEN** a person has scrolled away and chooses Today
- **THEN** the axis scrolls back to the today marker

#### Scenario: Today is outside the axis

- **WHEN** every dated item on the board lies before or after today
- **THEN** the Today action is unavailable

### Requirement: The frozen column names the item it heads

The frozen column SHALL name an item's title, board when it has one, status, target window or due date, and progress for an initiative. A card SHALL also name its type. A top-level swimlane SHALL additionally name how many items sit below it and how many have no dates. The top-level heading SHALL be the leftmost label in its swimlane, with every descendant indented to its right.

#### Scenario: A top-level swimlane heading

- **WHEN** a person reads a top-level initiative's heading
- **THEN** its board, status, dates, progress and the count of items below are visible
- **AND** the heading's name begins to the left of its first child's name

#### Scenario: A card row

- **WHEN** a person reads a card below an initiative
- **THEN** its board and type are visible
- **AND** its due date is visible when it has one
