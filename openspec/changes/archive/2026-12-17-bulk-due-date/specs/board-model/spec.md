## ADDED Requirements

### Requirement: Bulk triage sets a due date

The multi-select bar SHALL set or clear a due date for every selected item from its Triage group.
The date SHALL be one `YYYY-MM-DD` day; a malformed value SHALL be refused. Setting or clearing
SHALL change only the promised day and leave status, rollup, WIP, dependencies and metrics untouched.

#### Scenario: Setting a due date on a selection

- **WHEN** a person enters a due date in the Triage group for two selected cards
- **THEN** both cards carry that due date
- **AND** clearing the field removes it from both

#### Scenario: A malformed due date

- **WHEN** a caller supplies something other than a `YYYY-MM-DD` day
- **THEN** nothing changes
