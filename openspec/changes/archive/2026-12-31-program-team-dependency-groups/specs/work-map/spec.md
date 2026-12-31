## MODIFIED Requirements

### Requirement: Program team dependencies open into their work

The Program Work map SHALL let a person select a team-dependency row to open a dependency inspector
for that team pair. A team inspector SHALL list each related team once in **Team dependencies**, with
a count when repeated. The inspector SHALL show both teams, every program initiative and the combined
unique waiting and blocking work across the pair; work opens in the drawer while the map stays
team-level and people-free.

#### Scenario: Drilling into a team dependency

- **WHEN** a person selects a Team dependencies row on the Program Work map
- **THEN** the dependency inspector names the source and target teams and every program initiative involved
- **AND** it lists every waiting work item and blocking work item behind the team pair once
- **AND** all edges between the teams and the endpoint teams stay highlighted

#### Scenario: Repeated dependencies between two teams

- **WHEN** two dependency edges connect the same two teams through different program initiatives
- **THEN** the team inspector shows one Depends on row for the other team with a count of two
- **AND** the reverse team inspector shows one Waited on by row with a count of two
- **AND** opening the row shows both initiatives and the combined work items

#### Scenario: Opening dependency work

- **WHEN** a person selects a waiting or blocking work item from the dependency inspector
- **THEN** that item opens in the normal drawer with its off-board notice when it lives on a team board
- **AND** closing the drawer leaves the Program Work map and dependency inspector in place
- **AND** no individual person, assignee or avatar appears in the Program Work map reading
