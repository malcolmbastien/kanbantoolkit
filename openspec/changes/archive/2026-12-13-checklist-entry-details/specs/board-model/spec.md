## ADDED Requirements

### Requirement: A checklist entry may carry a person, a due day and a completion time

A checklist entry SHALL optionally carry who it is for (a person), the day it is due, and — while ticked — when it was ticked. Ticking an entry SHALL stamp its completion time; unticking SHALL take it away. None of the three SHALL affect status, rollup, WIP or filters.

#### Scenario: Ticked with a time

- **WHEN** a person ticks a checklist entry
- **THEN** the entry records when it was ticked
- **AND** unticking it removes that time again

#### Scenario: Given to a person for a day

- **WHEN** a person sets a checklist entry's assignee and due date
- **THEN** the entry row shows the person's initials and the due day
- **AND** both survive a reload and a round trip through the server

### Requirement: Entry person and date are set from a calendar popover

The calendar button on a checklist entry SHALL open a popover by the button holding the person choice and a single date field, raising the native date picker where the browser supports it. The entry row itself SHALL NOT grow a second row. Escape or a press outside SHALL close the popover without closing the drawer.

#### Scenario: Picking a day

- **WHEN** a person clicks an entry's calendar icon and chooses a day
- **THEN** the entry shows that due day beside its text
- **AND** no expanded row has appeared in the checklist

#### Scenario: Clearing the day

- **WHEN** a person presses Clear date in the popover
- **THEN** the entry no longer shows a due day
