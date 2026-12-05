# timeline Specification

## Purpose

Lets a Program board's timeline show the plan for the work below its top-level initiatives.

## Requirements

### Requirement: A Program board's timeline groups work by its top-level initiatives

On a Program board, the timeline SHALL draw one collapsible swimlane per top-level initiative among the initiatives placed on that board. A top-level initiative SHALL be one whose parent initiative is not also placed on the board. Every placed initiative SHALL appear in exactly one swimlane.

#### Scenario: A nested initiative is shown below its top-level initiative

- **WHEN** a Program board holds a top-level initiative and a nested initiative below it
- **THEN** the nested initiative appears on an indented row inside the top-level initiative's swimlane
- **AND** it does not appear as a separate top-level swimlane

#### Scenario: A placed initiative whose parent lives on another board

- **WHEN** a Program board holds an initiative whose parent is not placed on that board
- **THEN** that initiative heads its own swimlane
- **AND** its descendants appear below it

### Requirement: A swimlane shows all dated descendants, including cards

A Program board's swimlane SHALL include every non-archived descendant of its top-level initiative that has a target start or target end date, whether the descendant is an initiative or a card. Descendants from other boards SHALL be included. An item SHALL NOT appear in more than one swimlane.

#### Scenario: A team card below a nested initiative

- **WHEN** a card on a linked team board is a descendant of an initiative in the swimlane
- **THEN** the card appears on its own row beneath that initiative
- **AND** its board is named in the row

#### Scenario: An archived descendant

- **WHEN** a descendant is archived
- **THEN** it is absent from the swimlane

### Requirement: Undated work is counted, never placed

A descendant with neither target date SHALL NOT be given a position on the axis. The swimlane SHALL name how many descendants have no target dates. A top-level initiative with no dated work anywhere below it SHALL appear in the unscheduled tray.

#### Scenario: A swimlane with undated descendants

- **WHEN** a top-level initiative has two dated children and one undated child
- **THEN** the two dated children have rows
- **AND** the swimlane says that one item has no target dates

#### Scenario: A wholly undated top-level initiative

- **WHEN** neither a top-level initiative nor any of its descendants has a target date
- **THEN** the top-level initiative appears in the unscheduled tray
- **AND** it is not drawn as a swimlane on the axis

### Requirement: A swimlane can be collapsed and keeps its place

A person SHALL be able to collapse a swimlane. Collapsing SHALL hide its descendant rows without hiding the top-level initiative's row or changing the axis. The collapsed state SHALL NOT be workspace data.

#### Scenario: Collapsing a swimlane

- **WHEN** a person collapses a swimlane
- **THEN** its descendant rows disappear
- **AND** the top-level initiative's row and bar remain
- **AND** another swimlane's rows stay in their own place on the axis

### Requirement: The timeline stays read-only

Rows, bars, and the collapse control SHALL NOT reschedule or edit work. Opening a row SHALL open its item in the existing panel.

#### Scenario: Opening a child row

- **WHEN** a person activates a child row
- **THEN** the item's panel opens
- **AND** no date is written

### Requirement: Other board types keep their flat reading

A Team or Portfolio board's timeline SHALL keep its current flat list of initiatives.

#### Scenario: A Team board's timeline

- **WHEN** a person opens a Team board's timeline
- **THEN** each scheduled initiative keeps its own row
- **AND** no swimlane grouping is introduced
