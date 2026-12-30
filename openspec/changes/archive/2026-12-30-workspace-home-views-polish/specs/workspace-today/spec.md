## ADDED Requirements

### Requirement: Today's rail entry counts assigned work

The Today entry in the workspace rail SHALL show the current person's count of open assigned issues
and a second red count of those that are overdue or blocked. Both SHALL derive from the same
assigned work Today's My work table shows, and the red count SHALL be omitted when none exist.

#### Scenario: Today's rail counts agree with My work

- **WHEN** a person with assigned open work opens the workspace
- **THEN** the Today rail entry shows the same all-issues count as the All issues cell
- **AND** a red number shows how many of those issues are overdue or blocked
