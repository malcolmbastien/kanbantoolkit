## ADDED Requirements

### Requirement: Program team dependencies open into their work

The Program Work map SHALL let a person select a team-dependency row to open a dependency inspector
for that edge. It SHALL show the source and target teams, the program initiative context, the
waiting work items and the blocking work items behind the connection. Selecting a work item SHALL
open it in the normal drawer while keeping the Program Work map team-level, read-only and free of
people.

#### Scenario: Drilling into a team dependency

- **WHEN** a person selects a Team dependencies row on the Program Work map
- **THEN** the dependency inspector names the source and target teams and the program initiative
- **AND** it lists the waiting work items and blocking work items behind the edge
- **AND** the edge and its endpoint teams stay highlighted

#### Scenario: Opening dependency work

- **WHEN** a person selects a waiting or blocking work item from the dependency inspector
- **THEN** that item opens in the normal drawer with its off-board notice when it lives on a team board
- **AND** closing the drawer leaves the Program Work map and dependency inspector in place
- **AND** no individual person, assignee or avatar appears in the Program Work map reading
