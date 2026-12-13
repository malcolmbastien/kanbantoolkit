## MODIFIED Requirements

### Requirement: Entry person and date are set from a calendar popover

The calendar button on a checklist entry SHALL open a date picker directly, rendered by the app and positioned wholly inside the viewport wherever the entry sits. A separate person control SHALL open a menu of Nobody and the workspace's people — avatar slot and aligned name per row, current assignee ticked — and SHALL show the assignee's avatar, or the generic person icon when none. Choosing a day SHALL set the entry's due date; choosing Nobody SHALL clear its person.

#### Scenario: Picking a day

- **WHEN** a person clicks an entry's calendar icon and chooses a day
- **THEN** the entry shows that due day beside its text
- **AND** the picker was fully inside the viewport

#### Scenario: Clearing the day

- **WHEN** a person presses Clear date in the picker
- **THEN** the entry no longer shows a due day

#### Scenario: Giving the entry to a person

- **WHEN** a person chooses a name from the entry's person menu
- **THEN** the entry's person control shows that person's avatar
- **AND** the menu's rows align their names in one column, avatar first
