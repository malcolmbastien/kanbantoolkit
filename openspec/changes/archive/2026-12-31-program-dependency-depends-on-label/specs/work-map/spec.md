## MODIFIED Requirements

### Requirement: Program team dependencies open into their work

The Program Work map SHALL let a person select a team-dependency node or row to open one dependency
inspector for that team pair. A team inspector SHALL list each related team once per direction in
**Team dependencies**, with a count. The inspector SHALL show both teams and, for each direction
present, its program initiatives, its **Waiting work** and the work it **Depends on**. Work opens in
the drawer while the map stays team-level and people-free.

#### Scenario: Drilling into a team dependency

- **WHEN** a person selects a Team dependencies row on the Program Work map
- **THEN** the dependency inspector names the source and target teams and every program initiative involved
- **AND** its **Waiting work** list and **Depends on** list name each item behind that direction once
- **AND** all edges between the teams and the endpoint teams stay highlighted

#### Scenario: Repeated dependencies between two teams

- **WHEN** two dependency edges connect the same two teams through different program initiatives
- **THEN** the team inspector shows one Depends on row for the other team with a count of two
- **AND** the reverse team inspector shows one Waited on by row with a count of two
- **AND** opening the row shows both initiatives and the combined work items

#### Scenario: Dependencies in both directions

- **WHEN** one team depends on another and the other team also depends on it
- **THEN** the inspector shows one direction section for each team's dependencies, each with its own initiatives, **Waiting work** and **Depends on** items
- **AND** the team inspector lists the other team once under Depends on and once under Waited on by, with each direction's count

#### Scenario: Opening dependency work

- **WHEN** a person selects an item from the dependency inspector's **Waiting work** or **Depends on** list
- **THEN** that item opens in the normal drawer with its off-board notice when it lives on a team board
- **AND** closing the drawer leaves the Program Work map and dependency inspector in place
- **AND** no individual person, assignee or avatar appears in the Program Work map reading
