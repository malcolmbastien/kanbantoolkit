## MODIFIED Requirements

### Requirement: Timeline can expand or collapse every initiative group at once

The timeline SHALL offer **Expand all** and **Collapse all** buttons in the frozen column directly
below the Initiative header and above the initiative rows, with an aligned axis spacer. They SHALL
set every visible initiative group with children expanded or collapsed, including synthetic groups
from grouping, and update each group's chevron. Each SHALL be disabled when there is nothing to
change; state SHALL stay view-local and reset on a board change.

#### Scenario: Expanding a Team board's groups

- **WHEN** a person presses Expand all on a Team timeline whose initiatives are folded
- **THEN** every initiative's child rows appear and each group chevron is expanded
- **AND** Expand all becomes disabled and Collapse all becomes available

#### Scenario: Collapsing a Program board's groups

- **WHEN** a person presses Collapse all on a Program timeline
- **THEN** every swimlane's descendant rows fold away while its header stays
- **AND** pressing Expand all restores them
