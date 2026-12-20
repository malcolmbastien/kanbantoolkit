## ADDED Requirements

### Requirement: Initiative Health and the drawer carry the same warnings

The dashboard's **Health** column SHALL show every warning the initiative's side drawer shows,
including the initiative's own **Blocked**, **Overdue**, **Due soon**, **Late start**, **Due before
target** and **N depends on it** warnings alongside the rollup findings about the work below. The
label, reason and tone SHALL match, and own warnings SHALL count toward the Health level. A
completed or archived initiative SHALL carry no own warning.

#### Scenario: A past target start on a not-started initiative

- **WHEN** a Backlog or Not Started initiative has a target start date before today
- **THEN** its Health column shows **Late start**
- **AND** its drawer shows the same **Late start** warning

#### Scenario: An initiative's own due date

- **WHEN** an initiative is past its due date or due within a week
- **THEN** Health shows **Overdue** or **Due soon** respectively
- **AND** the drawer carries the same warning

#### Scenario: The drawer and Health agree

- **WHEN** a person compares every warning in an initiative's drawer with its Health column
- **THEN** the same labels appear in both, with the own blocker shown in the drawer as its blocked
  callout and in Health as **Blocked**

#### Scenario: A completed initiative

- **WHEN** an initiative is Done or archived
- **THEN** its own overdue, due-soon, late-start, due-before-target and dependent warnings are not
  raised
