## MODIFIED Requirements

### Requirement: Entry person and date are set from a calendar popover

The calendar button SHALL open the native date picker directly, with no panel in between. A separate person control SHALL open a menu of Nobody and the workspace's people — avatar slot and aligned name per row, current assignee ticked — and SHALL show the assignee's avatar, or the generic person icon when none. Choosing a day sets the due date; Nobody clears the person.

#### Scenario: Picking a day

- **WHEN** a person clicks an entry's calendar icon and chooses a day
- **THEN** the entry shows that due day beside its text
- **AND** no expanded row or popover has appeared in the checklist

#### Scenario: Clearing the day

- **WHEN** a person presses the clear control beside a set due day
- **THEN** the entry no longer shows a due day

#### Scenario: Giving the entry to a person

- **WHEN** a person chooses a name from the entry's person menu
- **THEN** the entry's person control shows that person's avatar
- **AND** the menu's rows align their names in one column, avatar first
