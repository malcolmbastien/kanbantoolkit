## MODIFIED Requirements

### Requirement: Top-level column names step up from sub-columns

A top-level column name SHALL use the meta type step in capitals. A sub-column name SHALL stay at
the micro type step in normal case. A workflow header SHALL use the title type step, clearly above
the meta top-level column names.

#### Scenario: A top-level column and its sub-column

- **WHEN** a card sits in the Dev sub-column under In Progress
- **THEN** In Progress is drawn in capitals at the meta size
- **AND** Dev is drawn in normal case at the smaller micro size

#### Scenario: Workflow headers match columns

- **WHEN** the Cards workflow header and the Backlog column header are visible together
- **THEN** the workflow header uses the title type step above the column header's meta size
