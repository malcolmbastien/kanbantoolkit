## MODIFIED Requirements

### Requirement: Entry person and date are set from a calendar popover

The calendar button on a checklist entry SHALL open the native date picker directly, with no popover or panel in between. A separate person control in the same row SHALL open the native people dropdown. The entry row itself SHALL NOT grow a second row or an overlay panel. Choosing a day SHALL set the entry's due date; choosing Nobody SHALL clear its person; a clear control beside a set due day SHALL remove it.

#### Scenario: Picking a day

- **WHEN** a person clicks an entry's calendar icon and chooses a day
- **THEN** the entry shows that due day beside its text
- **AND** no expanded row or popover has appeared in the checklist

#### Scenario: Clearing the day

- **WHEN** a person presses the clear control beside a set due day
- **THEN** the entry no longer shows a due day

#### Scenario: Giving the entry to a person

- **WHEN** a person chooses a name from the entry's person control
- **THEN** the entry row shows that person's initials
