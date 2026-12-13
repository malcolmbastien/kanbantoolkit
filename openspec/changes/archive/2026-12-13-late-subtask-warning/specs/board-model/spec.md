## MODIFIED Requirements

### Requirement: A checklist entry may carry a person, a due day and a completion time

A sub-task SHALL optionally carry who it is for (a person), the day it is due, and — while ticked — when it was ticked. Ticking a sub-task SHALL stamp its completion time; unticking SHALL take it away. None of the three SHALL affect status, rollup, WIP or filters. Where a person reads them — the drawer's section, the card foot — they SHALL be named **Sub-tasks**.

#### Scenario: Ticked with a time

- **WHEN** a person ticks a sub-task
- **THEN** the sub-task records when it was ticked
- **AND** unticking it removes that time again

#### Scenario: Given to a person for a day

- **WHEN** a person sets a sub-task's assignee and due date
- **THEN** the entry row shows the person's initials and the due day
- **AND** both survive a reload and a round trip through the server

#### Scenario: Named as sub-tasks

- **WHEN** a person opens a card that carries sub-tasks
- **THEN** the drawer's section is headed **Sub-tasks** and the card foot's title names them so

### Requirement: Entry person and date are set from a calendar popover

The calendar button on a sub-task SHALL open a date picker directly, rendered by the app and positioned wholly inside the viewport wherever the sub-task sits. A separate person control SHALL open a menu of Nobody and the workspace's people — avatar slot and aligned name per row, current assignee ticked — and SHALL show the assignee's avatar, or the generic person icon when none. Choosing a day SHALL set the sub-task's due date; choosing Nobody SHALL clear its person.

#### Scenario: Picking a day

- **WHEN** a person clicks a sub-task's calendar icon and chooses a day
- **THEN** the sub-task shows that due day beside its text
- **AND** the picker was fully inside the viewport

#### Scenario: Clearing the day

- **WHEN** a person presses Clear date in the picker
- **THEN** the sub-task no longer shows a due day

#### Scenario: Giving the entry to a person

- **WHEN** a person chooses a name from the sub-task's person menu
- **THEN** the sub-task's person control shows that person's avatar

## ADDED Requirements

### Requirement: An open sub-task past its due day warns on its card

An open sub-task past its due day SHALL raise a warning on its card — *N late sub-tasks*, risk tone — in the drawer, on the card face and in the attention reading, from one rule. Its row SHALL show the late reading. A ticked sub-task SHALL NOT warn; one dateless SHALL say nothing. It SHALL NOT affect status, rollup, WIP or metrics, nor flag an initiative above.

#### Scenario: The day passes with the line still open

- **WHEN** a sub-task's due day has passed and it is still unticked
- **THEN** its card carries a *late sub-tasks* warning naming the count
- **AND** the sub-task's row shows how late it is instead of the bare day

#### Scenario: Ticked late is finished, not late

- **WHEN** a sub-task is ticked after its due day
- **THEN** no late warning is raised for it

#### Scenario: No day, no warning

- **WHEN** a sub-task carries no due day
- **THEN** nothing about it is raised, however old the card is
